"use client";

import CoinLoader from "@/components/coin-loader";
import React, { useState, useEffect, useCallback } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Send,
  Paperclip,
  MapPin,
  Image as ImageIcon,
  CheckCircle,
  Clock,
  Sparkles,

  Scissors,
  Code
} from "lucide-react";
import { supabase, syncAuthCookie } from "@/components/supabase-client";
import { ensureUserProfile, fetchPublicProfilesMap } from "@/lib/auth-helpers";
import type { Profile, Order, Message } from "@/lib/types";

// Conversation built from an order
interface Conversation {
  orderId: string;
  otherPerson: Profile;
  projectTitle: string;
  lastMessage: string;
  lastTimestamp: string;
  amount: number;
  escrowStatus: string;
  orderStatus: string;
  myRole: "client" | "artisan";
}

export default function InboxPage() {
  const router = useRouter();
  const [pageLoading, setPageLoading] = useState(true);
  const [userId, setUserId] = useState<string | null>(null);
  const [userProfile, setUserProfile] = useState<Profile | null>(null);

  // Conversations list (derived from orders)
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [activeOrderId, setActiveOrderId] = useState<string | null>(null);

  // Messages for the active conversation
  const [messages, setMessages] = useState<(Message & { sender?: Pick<Profile, "full_name" | "avatar_url"> })[]>([]);
  const [messagesLoading, setMessagesLoading] = useState(false);
  const [typedMessage, setTypedMessage] = useState("");

  const activeConv = conversations.find(c => c.orderId === activeOrderId) || null;

  // Fetch all orders as conversations
  const fetchConversations = useCallback(async (uid: string) => {
    const { data: orders } = await supabase
      .from("orders")
      .select("*")
      .or(`client_id.eq.${uid},artisan_id.eq.${uid}`)
      .neq("order_status", "cancelled")
      .order("updated_at", { ascending: false });

    if (!orders) {
      setConversations([]);
      return;
    }

    const otherIds = orders.map((o: any) => (o.client_id === uid ? o.artisan_id : o.client_id));
    const profilesMap = await fetchPublicProfilesMap(otherIds);

    const convs: Conversation[] = orders.map((order) => {
      const isClient = order.client_id === uid;
      const otherPerson = profilesMap[isClient ? order.artisan_id : order.client_id] || {
        id: isClient ? order.artisan_id : order.client_id,
        full_name: "KÒ WÓN Member",
      };
      return {
        orderId: order.id,
        otherPerson: otherPerson as Profile,
        projectTitle: order.title,
        lastMessage: "Loading latest message…",
        lastTimestamp: "",
        amount: order.amount,
        escrowStatus: order.escrow_status,
        orderStatus: order.order_status,
        myRole: isClient ? "client" : "artisan",
      } satisfies Conversation;
    });

    setConversations(convs);
    setActiveOrderId((current) => current ?? convs[0]?.orderId ?? null);

    void Promise.all(convs.map(async (conversation) => {
      const { data: latestMsg } = await supabase
        .from("messages")
        .select("content, created_at")
        .eq("order_id", conversation.orderId)
        .order("created_at", { ascending: false })
        .limit(1)
        .maybeSingle();
      return { orderId: conversation.orderId, latestMsg };
    })).then((previews) => {
      const previewByOrder = new Map(previews.map(({ orderId, latestMsg }) => [orderId, latestMsg]));
      setConversations((current) => current.map((conversation) => {
        const latestMsg = previewByOrder.get(conversation.orderId);
        return {
          ...conversation,
          lastMessage: latestMsg?.content || "No messages yet",
          lastTimestamp: latestMsg?.created_at
            ? new Date(latestMsg.created_at).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })
            : "",
        };
      }));
    });
  }, []);

  // Fetch messages for an order
  const fetchMessages = useCallback(async (orderId: string) => {
    setMessagesLoading(true);
    const { data } = await supabase
      .from("messages")
      .select("*")
      .eq("order_id", orderId)
      .order("created_at", { ascending: true });
    if (data) {
      const profilesMap = await fetchPublicProfilesMap(data.map((m: any) => m.sender_id));
      setMessages(data.map((m: any) => ({ ...m, sender: profilesMap[m.sender_id] })) as any);
    }
    setMessagesLoading(false);
  }, []);

  // Init
  useEffect(() => {
    const init = async () => {
      setPageLoading(true);
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) {
        syncAuthCookie(false);
        router.replace("/auth/login?redirect=/dashboard/inbox");
        return;
      }

      setUserId(user.id);
      const profile = await ensureUserProfile(user);
      if (profile) setUserProfile(profile);

      await fetchConversations(user.id);
      setPageLoading(false);
    };
    init();
  }, [router, fetchConversations]);

  // Load messages when active order changes
  useEffect(() => {
    if (activeOrderId) fetchMessages(activeOrderId);
  }, [activeOrderId, fetchMessages]);

  // Send message
  const handleSendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!typedMessage.trim() || !userId || !activeOrderId) return;

    await supabase.from("messages").insert({
      order_id: activeOrderId,
      sender_id: userId,
      content: typedMessage,
    });

    setTypedMessage("");
    await fetchMessages(activeOrderId);
  };

  // Escrow actions via authorized RPCs
  const handleEscrowAction = async (action: "release" | "revision") => {
    if (!activeOrderId || !userId) return;

    if (action === "release") {
      const { error } = await supabase.rpc("complete_order_and_release", {
        p_order_id: activeOrderId,
      });
      if (error) {
        alert("Could not complete order: " + error.message);
        return;
      }
    } else {
      const { error } = await supabase.rpc("request_order_revision", {
        p_order_id: activeOrderId,
      });
      if (error) {
        alert("Could not request revision: " + error.message);
        return;
      }
    }

    await fetchMessages(activeOrderId);
    if (userId) await fetchConversations(userId);
  };

  const handleArtisanSubmit = async () => {
    if (!activeOrderId || !userId) return;

    const { error } = await supabase.rpc("mark_order_delivered", {
      p_order_id: activeOrderId,
    });
    if (error) {
      alert("Could not mark delivered: " + error.message);
      return;
    }

    await supabase.from("messages").insert({
      order_id: activeOrderId,
      sender_id: userId,
      content: "I have submitted the latest deliverables for your review.",
    });

    await fetchMessages(activeOrderId);
    if (userId) await fetchConversations(userId);
  };

  if (pageLoading) {
    return (
      <div className="h-screen pb-24 lg:pb-0 bg-background text-foreground flex flex-col font-sans">
        <div className="flex-1 flex items-center justify-center">
          <CoinLoader />
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen pb-24 lg:pb-0 lg:h-dvh bg-background text-foreground flex flex-col font-sans lg:overflow-hidden">

      {/* Role info bar */}
      <div className="bg-card rounded-2xl border border-border px-6 py-3 border-b flex items-center gap-3 shrink-0">
        <span className="text-sm normal-case tracking-normal text-stone-600 font-bold">Messages</span>
        <span className="text-neutral-600">•</span>
        <span className="text-sm text-primary normal-case font-bold">{conversations.length} Orders</span>
      </div>

      {/* Three-panel layout */}
      <div className="flex-1 flex flex-col lg:flex-row lg:overflow-hidden w-full min-h-0">

        {/* LEFT: Conversations List */}
        <div className="w-full lg:w-72 max-h-52 lg:max-h-none border-b lg:border-r border-border flex flex-col bg-background shrink-0 overflow-y-auto">
          <div className="p-4 border-b border-border">
            <span className="text-sm normal-case tracking-normal text-stone-600 font-bold block">
              Contracts ({conversations.length})
            </span>
          </div>

          {conversations.length === 0 ? (
            <div className="p-6 text-center">
              <p className="text-sm text-stone-600">No active contracts yet.</p>
            </div>
          ) : (
            <div className="flex-1 divide-y divide-border/10">
              {conversations.map((conv) => {
                const isSelected = conv.orderId === activeOrderId;
                return (
                  <button
                    key={conv.orderId}
                    onClick={() => setActiveOrderId(conv.orderId)}
                    className={`w-full text-left p-5 flex flex-col gap-2 transition-all cursor-pointer ${
                      isSelected ? "bg-primary/5 border-l-2 border-primary" : "hover:bg-stone-50"
                    }`}
                  >
                    <div className="flex justify-between items-start w-full">
                      <div className="flex items-center gap-2">
                        <div className="h-7 w-7 bg-primary/10 border border-primary/20 flex items-center justify-center text-primary font-bold text-sm">
                          {conv.otherPerson?.full_name?.substring(0, 2)?.toUpperCase() || "?"}
                        </div>
                        <div>
                          <h4 className="text-sm font-bold text-foreground">{conv.otherPerson?.full_name || "User"}</h4>
                          <span className="text-sm text-stone-600 block capitalize">{conv.myRole === "client" ? "Artisan" : "Client"}</span>
                        </div>
                      </div>
                      <span className="text-sm text-stone-600">{conv.lastTimestamp}</span>
                    </div>

                    <div className="space-y-1">
                      <h5 className="font-sans text-sm font-semibold text-foreground line-clamp-1">{conv.projectTitle}</h5>
                      <p className="text-sm text-stone-600 line-clamp-2 leading-snug font-normal">{conv.lastMessage}</p>
                    </div>

                    <div className="flex items-center justify-between pt-1">
                      <span className="text-sm normal-case tracking-normal text-stone-600 font-medium">
                        ₦{conv.amount.toLocaleString()} Escrow
                      </span>
                      <span className={`text-sm normal-case font-bold px-1.5 py-0.5 border ${
                        conv.escrowStatus === "released"
                          ? "bg-green-500/10 text-green-600 border-green-500/20"
                          : conv.orderStatus === "delivered"
                          ? "bg-yellow-500/10 text-yellow-600 border-yellow-500/20"
                          : "bg-primary/10 text-primary border-primary/20"
                      }`}>
                        {conv.escrowStatus === "released" ? "Released" : conv.orderStatus === "delivered" ? "Review Pending" : conv.orderStatus}
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {/* CENTER: Chat Panel */}
        {activeConv ? (
          <div className="flex-1 flex flex-col bg-background relative overflow-hidden min-h-[65vh] lg:min-h-0">
            {/* Chat Header */}
            <div className="px-6 py-4 border-b border-border flex items-center justify-between bg-card rounded-2xl border shrink-0">
              <div className="flex items-center gap-3">
                <div>
                  <h3 className="text-sm font-bold">{activeConv.otherPerson?.full_name}</h3>
                  <p className="text-sm text-stone-600 flex items-center gap-1">
                    <MapPin className="h-3 w-3 text-primary shrink-0" />
                    {activeConv.otherPerson?.school || "Nigeria"}
                  </p>
                </div>
              </div>
              <span className="text-sm font-bold bg-card rounded-2xl border border-border px-2 py-0.5 text-stone-600 normal-case tracking-normal">
                {activeConv.myRole === "client" ? "You are Client" : "You are Artisan"}
              </span>
            </div>

            {/* Messages */}
            <div className="flex-grow p-6 overflow-y-auto space-y-4">
              {messagesLoading ? (
                <div className="flex items-center justify-center h-full">
                  <CoinLoader size={20} label="Working" />
                </div>
              ) : messages.length === 0 ? (
                <div className="flex items-center justify-center h-full">
                  <p className="text-sm text-stone-600">No messages yet. Start the conversation!</p>
                </div>
              ) : (
                messages.map((msg) => {
                  if (msg.is_system) {
                    return (
                      <div key={msg.id} className="flex justify-center my-4">
                        <div className="bg-primary/5 text-primary border border-primary/20 text-sm font-medium px-4 py-2 text-center max-w-md flex items-center gap-2">
                          <Sparkles className="h-4 w-4 shrink-0" />
                          <span>{msg.content}</span>
                        </div>
                      </div>
                    );
                  }

                  const isOwnMessage = msg.sender_id === userId;
                  return (
                    <div key={msg.id} className={`flex ${isOwnMessage ? "justify-end" : "justify-start"}`}>
                      <div className={`max-w-md space-y-1 ${isOwnMessage ? "text-right" : "text-left"}`}>
                        <div className={`p-4 text-sm leading-relaxed rounded-lg ${
                          isOwnMessage
                            ? "bg-foreground text-background   font-medium"
                            : "bg-card rounded-2xl border border-border text-foreground border border-border/15"
                        }`}>
                          {msg.content}

                          {msg.attachment_name && (
                            <div className="mt-3 border border-border bg-background/50 p-3 flex items-center gap-3 text-left text-sm text-foreground">
                              <ImageIcon className="h-5 w-5 text-primary shrink-0" />
                              <div className="flex-1 min-w-0">
                                <p className="font-semibold truncate">{msg.attachment_name}</p>
                                <span className="text-sm text-stone-600 normal-case tracking-normal">Attachment</span>
                              </div>
                            </div>
                          )}
                        </div>
                        <span className="text-sm text-stone-600 px-1">
                          {new Date(msg.created_at).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
                        </span>
                      </div>
                    </div>
                  );
                })
              )}
            </div>

            {/* Message Input */}
            <form onSubmit={handleSendMessage} className="p-4 bg-background border-t border-border flex gap-3 shrink-0">

              <input aria-label="Send a message..."
                type="text"
                placeholder="Send a message..."
                value={typedMessage}
                onChange={(e) => setTypedMessage(e.target.value)}
                className="min-w-0 flex-grow bg-card rounded-2xl border border-border text-sm px-4 py-2.5 outline-none focus:border-primary placeholder-neutral-500"
              />
              <button type="submit" aria-label="Send message" disabled={!typedMessage.trim()} className="p-2.5 disabled:opacity-50 min-w-11 min-h-11 bg-primary text-primary-foreground hover:bg-foreground hover:text-background transition-colors cursor-pointer">
                <Send className="h-4 w-4" />
              </button>
            </form>
          </div>
        ) : (
          <div className="flex-1 flex items-center justify-center bg-background">
            <p className="text-sm text-stone-600">Select a conversation or start a new contract.</p>
          </div>
        )}

        {/* RIGHT: Escrow Controls */}
        {activeConv && (
          <div className="w-full lg:w-72 border-t lg:border-l border-border bg-background p-6 flex flex-col gap-6 shrink-0 overflow-y-auto">
            <div className="space-y-1.5 border-b border-border pb-4">
              <span className="text-sm normal-case tracking-normal text-stone-600 font-bold block">Order details</span>
              <h4 className="font-sans text-sm font-semibold line-clamp-2">{activeConv.projectTitle}</h4>
            </div>

            {activeConv.escrowStatus !== "released" ? (
              <div className="space-y-4">
                <div className="bg-primary/5 p-4 border border-primary/20 space-y-2">
                  <span className="text-sm normal-case text-primary font-bold block">Order payment status</span>
                  <p className="text-xl font-sans font-bold">₦{activeConv.amount.toLocaleString()}</p>
                  <p className="text-sm text-stone-600 leading-normal font-normal">
                    Funds held in escrow until released by the client.
                  </p>
                </div>

                {activeConv.myRole === "client" ? (
                  <div className="space-y-2.5 pt-2">
                    <span className="text-sm normal-case tracking-normal text-stone-600 font-bold block">Client Actions</span>
                    {activeConv.orderStatus === "delivered" ? (
                      <>
                        <button onClick={() => handleEscrowAction("release")}
                          className="w-full bg-primary text-primary-foreground font-semibold normal-case text-sm tracking-normal py-2.5 hover:bg-foreground hover:text-background transition-colors cursor-pointer">
                          Approve & Release Funds
                        </button>
                        <button onClick={() => handleEscrowAction("revision")}
                          className="w-full border border-border hover:border-red-500 hover:text-red-500 text-sm normal-case font-bold py-2.5 transition-colors cursor-pointer">
                          Request Revisions
                        </button>
                      </>
                    ) : (
                      <div className="p-3 bg-card rounded-2xl border border-border text-stone-600 text-sm leading-normal text-center">
                        Awaiting artisan delivery to activate review.
                      </div>
                    )}
                  </div>
                ) : (
                  <div className="space-y-2.5 pt-2">
                    <span className="text-sm normal-case tracking-normal text-stone-600 font-bold block">Artisan Actions</span>
                    {activeConv.orderStatus === "in_progress" || activeConv.orderStatus === "revision" ? (
                      <button onClick={handleArtisanSubmit}
                        className="w-full bg-primary text-primary-foreground font-semibold normal-case text-sm tracking-normal py-2.5 hover:bg-foreground hover:text-background transition-colors cursor-pointer">
                        Submit Work for Review
                      </button>
                    ) : (
                      <div className="p-3 bg-card rounded-2xl border border-border text-stone-600 text-sm leading-normal text-center">
                        Milestone under client review.
                      </div>
                    )}
                  </div>
                )}
              </div>
            ) : (
              <div className="space-y-3">
                <div className="bg-green-500/5 p-4 border border-green-500/20 text-center space-y-2">
                  <CheckCircle className="h-8 w-8 text-green-500 mx-auto" />
                  <h5 className="text-sm font-bold text-green-600">Payment Released</h5>
                  <p className="text-sm text-stone-600 leading-normal">
                    All funds have been deposited to the artisan.
                  </p>
                </div>
              </div>
            )}

            <div className="border-t border-border pt-4 space-y-3">
              <span className="text-sm normal-case tracking-normal text-stone-600 font-bold block">Status</span>
              <div className="text-sm space-y-2 text-stone-600">
                <div className="flex justify-between">
                  <span>Contract:</span>
                  <span className="font-semibold text-foreground">KW-{activeConv.orderId.substring(0, 6).toUpperCase()}</span>
                </div>
                <div className="flex justify-between">
                  <span>Escrow:</span>
                  <span className="font-semibold text-foreground normal-case">{activeConv.escrowStatus}</span>
                </div>
                <div className="flex justify-between">
                  <span>Order:</span>
                  <span className="font-semibold text-foreground normal-case">{activeConv.orderStatus}</span>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
