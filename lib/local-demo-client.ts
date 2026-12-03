// Local browser fallback client used when real Supabase credentials
// are not yet configured in .env.local. Persists demo accounts, sessions,
// profiles, and uploaded images in localStorage so auth & profile flows work
// end-to-end locally.

type AuthChangeEvent = "INITIAL_SESSION" | "SIGNED_IN" | "SIGNED_OUT" | "USER_UPDATED";

export interface DemoUser {
  id: string;
  email: string;
  user_metadata: Record<string, any>;
  created_at: string;
}

export interface DemoSession {
  access_token: string;
  token_type: "bearer";
  user: DemoUser;
}

type StoredUserRecord = {
  id: string;
  email: string;
  password: string;
  verified: boolean;
  user_metadata: Record<string, any>;
  created_at: string;
};

type AuthListener = (event: AuthChangeEvent, session: DemoSession | null) => void;

const USERS_KEY = "kowon_demo_users";
const SESSION_KEY = "kowon_demo_session";
const PENDING_SIGNUP_KEY = "kowon_demo_pending_signup";
const DB_PREFIX = "kowon_demo_db_";
const STORAGE_PREFIX = "kowon_demo_storage_";

const listeners = new Set<AuthListener>();

function isBrowser(): boolean {
  return typeof window !== "undefined" && typeof window.localStorage !== "undefined";
}

function readJson<T>(key: string, fallback: T): T {
  if (!isBrowser()) return fallback;
  try {
    const raw = window.localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

function writeJson(key: string, value: unknown): void {
  if (!isBrowser()) return;
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Ignore storage quota errors in demo mode
  }
}

export function syncAuthCookie(isAuthenticated: boolean): void {
  if (typeof document === "undefined") return;
  if (isAuthenticated) {
    document.cookie = "kowon-auth=1; path=/; max-age=604800; SameSite=Lax";
  } else {
    document.cookie = "kowon-auth=; path=/; max-age=0; SameSite=Lax";
  }
}

function generateId(): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID();
  }
  return `demo-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}

function getUsers(): StoredUserRecord[] {
  return readJson<StoredUserRecord[]>(USERS_KEY, []);
}

function saveUsers(users: StoredUserRecord[]): void {
  writeJson(USERS_KEY, users);
}

function getCurrentSession(): DemoSession | null {
  return readJson<DemoSession | null>(SESSION_KEY, null);
}

function setCurrentSession(session: DemoSession | null, event: AuthChangeEvent): void {
  if (!isBrowser()) return;
  if (session) {
    writeJson(SESSION_KEY, session);
    syncAuthCookie(true);
  } else {
    window.localStorage.removeItem(SESSION_KEY);
    syncAuthCookie(false);
  }
  listeners.forEach((cb) => {
    try {
      cb(event, session);
    } catch {
      // Isolate listener errors
    }
  });
}

function toDemoUser(record: StoredUserRecord): DemoUser {
  return {
    id: record.id,
    email: record.email,
    user_metadata: record.user_metadata || {},
    created_at: record.created_at,
  };
}

function getTable<T = Record<string, any>>(table: string): T[] {
  return readJson<T[]>(`${DB_PREFIX}${table}`, []);
}

function saveTable<T = Record<string, any>>(table: string, rows: T[]): void {
  writeJson(`${DB_PREFIX}${table}`, rows);
}

function upsertProfileFromUser(record: StoredUserRecord): void {
  const profiles = getTable<Record<string, any>>("profiles");
  const meta = record.user_metadata || {};
  const existingIdx = profiles.findIndex((p) => p.id === record.id);
  const now = new Date().toISOString();

  if (existingIdx >= 0) {
    profiles[existingIdx] = {
      ...profiles[existingIdx],
      email: record.email,
      full_name: profiles[existingIdx].full_name || meta.full_name || "",
      role: meta.role || profiles[existingIdx].role || "student",
      school: meta.school ?? profiles[existingIdx].school ?? null,
      skill_category: meta.skill ?? meta.skill_category ?? profiles[existingIdx].skill_category ?? null,
      company_name: meta.company_name ?? profiles[existingIdx].company_name ?? null,
      avatar_url: meta.avatar_url ?? profiles[existingIdx].avatar_url ?? null,
      updated_at: now,
    };
  } else {
    profiles.push({
      id: record.id,
      full_name: meta.full_name || "",
      email: record.email,
      role: meta.role || "student",
      school: meta.school ?? null,
      skill_category: meta.skill ?? meta.skill_category ?? null,
      company_name: meta.company_name ?? null,
      avatar_url: meta.avatar_url ?? null,
      bio: null,
      portfolio_url: null,
      phone: null,
      location: null,
      rank: "Bronze",
      is_verified: false,
      is_subscribed: false,
      skills: [],
      completed_jobs: 0,
      avg_rating: 0,
      total_reviews: 0,
      total_earnings: 0,
      total_spent: 0,
      created_at: now,
      updated_at: now,
    });
  }
  saveTable("profiles", profiles);
}

function enrichRow(table: string, row: Record<string, any>, selectSpec: string): Record<string, any> {
  if (!selectSpec || selectSpec === "*") return { ...row };
  const result = { ...row };
  const profiles = getTable<Record<string, any>>("profiles");

  if (selectSpec.includes("artisan:profiles")) {
    result.artisan = profiles.find((p) => p.id === row.artisan_id) || null;
  }
  if (selectSpec.includes("client:profiles")) {
    result.client = profiles.find((p) => p.id === row.client_id) || null;
  }
  if (selectSpec.includes("reviewer:profiles")) {
    result.reviewer = profiles.find((p) => p.id === row.reviewer_id) || null;
  }
  if (selectSpec.includes("sender:profiles")) {
    result.sender = profiles.find((p) => p.id === row.sender_id) || null;
  }
  if (selectSpec.includes("project:projects")) {
    const projects = getTable<Record<string, any>>("projects");
    const proj = projects.find((p) => p.id === row.project_id) || null;
    result.project = proj
      ? { ...proj, client: profiles.find((p) => p.id === proj.client_id) || null }
      : null;
  }
  if (selectSpec.includes("proposals(")) {
    const proposals = getTable<Record<string, any>>("proposals").filter((p) => p.project_id === row.id);
    if (selectSpec.includes("proposals(count)")) {
      result.proposals = [{ count: proposals.length }];
    } else {
      result.proposals = proposals.map((p) => ({
        ...p,
        artisan: profiles.find((pr) => pr.id === p.artisan_id) || null,
      }));
    }
  }
  return result;
}

class DemoQueryBuilder implements PromiseLike<{ data: any; error: { message: string } | null }> {
  private table: string;
  private op: "select" | "insert" | "update" | "upsert" | "delete" = "select";
  private selectSpec = "*";
  private payload: any = null;
  private upsertOnConflict = "id";
  private filters: Array<(row: Record<string, any>) => boolean> = [];
  private orderBy: { col: string; ascending: boolean } | null = null;
  private maxRows: number | null = null;
  private mode: "many" | "single" | "maybeSingle" = "many";

  constructor(table: string) {
    this.table = table;
  }

  select(columns = "*") {
    if (this.op === "select") {
      this.selectSpec = columns;
    }
    return this;
  }

  insert(values: Record<string, any> | Record<string, any>[]) {
    this.op = "insert";
    this.payload = values;
    return this;
  }

  update(values: Record<string, any>) {
    this.op = "update";
    this.payload = values;
    return this;
  }

  upsert(values: Record<string, any> | Record<string, any>[], options?: { onConflict?: string }) {
    this.op = "upsert";
    this.payload = values;
    if (options?.onConflict) this.upsertOnConflict = options.onConflict;
    return this;
  }

  delete() {
    this.op = "delete";
    return this;
  }

  eq(col: string, val: any) {
    this.filters.push((row) => row[col] === val);
    return this;
  }

  neq(col: string, val: any) {
    this.filters.push((row) => row[col] !== val);
    return this;
  }

  or(expr: string) {
    const clauses = expr.split(",").map((part) => part.trim());
    this.filters.push((row) =>
      clauses.some((clause) => {
        const [col, op, val] = clause.split(".");
        if (op === "eq") return String(row[col]) === val;
        return false;
      })
    );
    return this;
  }

  order(col: string, opts?: { ascending?: boolean }) {
    this.orderBy = { col, ascending: opts?.ascending !== false };
    return this;
  }

  limit(n: number) {
    this.maxRows = n;
    return this;
  }

  single() {
    this.mode = "single";
    return this;
  }

  maybeSingle() {
    this.mode = "maybeSingle";
    return this;
  }

  private async execute(): Promise<{ data: any; error: { message: string } | null }> {
    const rows = getTable<Record<string, any>>(this.table);
    const matches = (row: Record<string, any>) => this.filters.every((fn) => fn(row));
    const now = new Date().toISOString();

    if (this.op === "insert") {
      const items = Array.isArray(this.payload) ? this.payload : [this.payload];
      const inserted = items.map((item) => ({
        id: item.id || generateId(),
        created_at: item.created_at || now,
        updated_at: item.updated_at || now,
        ...item,
      }));
      saveTable(this.table, [...rows, ...inserted]);
      const data = this.mode === "many" ? inserted : inserted[0] ?? null;
      return { data, error: null };
    }

    if (this.op === "upsert") {
      const items = Array.isArray(this.payload) ? this.payload : [this.payload];
      const next = [...rows];
      const upserted: Record<string, any>[] = [];

      for (const item of items) {
        const key = this.upsertOnConflict;
        const idx = next.findIndex((r) => r[key] !== undefined && r[key] === item[key]);
        if (idx >= 0) {
          next[idx] = { ...next[idx], ...item, updated_at: now };
          upserted.push(next[idx]);
        } else {
          const created = {
            id: item.id || generateId(),
            created_at: item.created_at || now,
            updated_at: now,
            ...item,
          };
          next.push(created);
          upserted.push(created);
        }
      }
      saveTable(this.table, next);
      const data = this.mode === "many" ? upserted : upserted[0] ?? null;
      return { data, error: null };
    }

    if (this.op === "update") {
      const updatedRows: Record<string, any>[] = [];
      const next = rows.map((row) => {
        if (matches(row)) {
          const updated = { ...row, ...this.payload, updated_at: now };
          updatedRows.push(updated);
          return updated;
        }
        return row;
      });
      saveTable(this.table, next);
      const data = this.mode === "many" ? updatedRows : updatedRows[0] ?? null;
      return { data, error: null };
    }

    if (this.op === "delete") {
      const remaining = rows.filter((row) => !matches(row));
      saveTable(this.table, remaining);
      return { data: null, error: null };
    }

    // SELECT
    let result = rows.filter(matches).map((r) => enrichRow(this.table, r, this.selectSpec));
    if (this.orderBy) {
      const { col, ascending } = this.orderBy;
      result.sort((a, b) => {
        const av = a[col] ?? "";
        const bv = b[col] ?? "";
        if (av < bv) return ascending ? -1 : 1;
        if (av > bv) return ascending ? 1 : -1;
        return 0;
      });
    }
    if (this.maxRows !== null) {
      result = result.slice(0, this.maxRows);
    }

    if (this.mode === "single") {
      if (result.length === 0) {
        return { data: null, error: { message: "Row not found" } };
      }
      return { data: result[0], error: null };
    }
    if (this.mode === "maybeSingle") {
      return { data: result[0] ?? null, error: null };
    }
    return { data: result, error: null };
  }

  then<TResult1 = { data: any; error: { message: string } | null }, TResult2 = never>(
    onfulfilled?: ((value: { data: any; error: { message: string } | null }) => TResult1 | PromiseLike<TResult1>) | null,
    onrejected?: ((reason: any) => TResult2 | PromiseLike<TResult2>) | null
  ): Promise<TResult1 | TResult2> {
    return this.execute().then(onfulfilled, onrejected);
  }
}

function readFileAsDataUrl(file: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ""));
    reader.onerror = () => reject(new Error("Failed to read file"));
    reader.readAsDataURL(file);
  });
}

export function createLocalDemoClient() {
  return {
    auth: {
      async getSession() {
        const session = getCurrentSession();
        syncAuthCookie(Boolean(session));
        return { data: { session }, error: null };
      },

      async getUser() {
        const session = getCurrentSession();
        return { data: { user: session?.user ?? null }, error: null };
      },

      async signUp({
        email,
        password,
        options,
      }: {
        email: string;
        password: string;
        options?: { data?: Record<string, any> };
      }) {
        const normalizedEmail = email.trim().toLowerCase();
        const users = getUsers();
        if (users.some((u) => u.email.toLowerCase() === normalizedEmail)) {
          return {
            data: { user: null, session: null },
            error: { message: "An account with this email already exists. Please sign in instead." },
          };
        }

        const record: StoredUserRecord = {
          id: generateId(),
          email: normalizedEmail,
          password,
          verified: true,
          user_metadata: options?.data || {},
          created_at: new Date().toISOString(),
        };
        saveUsers([...users, record]);
        upsertProfileFromUser(record);

        const user = toDemoUser(record);
        const session: DemoSession = {
          access_token: `demo-token-${record.id}`,
          token_type: "bearer",
          user,
        };
        setCurrentSession(session, "SIGNED_IN");
        return { data: { user, session }, error: null };
      },

      async signInWithPassword({ email, password }: { email: string; password: string }) {
        const normalizedEmail = email.trim().toLowerCase();
        const users = getUsers();
        const found = users.find((u) => u.email.toLowerCase() === normalizedEmail);
        if (!found || found.password !== password) {
          return {
            data: { user: null, session: null },
            error: { message: "Invalid email or password. If you haven't registered in this browser yet, create an account first." },
          };
        }

        upsertProfileFromUser(found);
        const user = toDemoUser(found);
        const session: DemoSession = {
          access_token: `demo-token-${found.id}`,
          token_type: "bearer",
          user,
        };
        setCurrentSession(session, "SIGNED_IN");
        return { data: { user, session }, error: null };
      },

      async verifyOtp({ email, token }: { email: string; token: string; type: string }) {
        const pending = readJson<StoredUserRecord | null>(PENDING_SIGNUP_KEY, null);
        if (pending && pending.email === email.trim().toLowerCase() && token.length === 6) {
          pending.verified = true;
          const users = getUsers().filter((u) => u.id !== pending.id);
          saveUsers([...users, pending]);
          upsertProfileFromUser(pending);
          const session: DemoSession = {
            access_token: `demo-token-${pending.id}`,
            token_type: "bearer",
            user: toDemoUser(pending),
          };
          setCurrentSession(session, "SIGNED_IN");
          return { data: { user: session.user, session }, error: null };
        }
        return {
          data: { user: null, session: null },
          error: { message: "Invalid verification code." },
        };
      },

      async resend(_opts: { type: string; email: string }) {
        return { data: {}, error: null };
      },

      async signInWithOAuth({ options }: { provider: string; options?: { redirectTo?: string } }) {
        if (!isBrowser()) return { data: {}, error: null };
        const users = getUsers();
        const demoGoogleEmail = "google.user@kowon.demo";
        let record = users.find((u) => u.email === demoGoogleEmail);
        if (!record) {
          record = {
            id: generateId(),
            email: demoGoogleEmail,
            password: "",
            verified: true,
            user_metadata: { full_name: "Google Member" },
            created_at: new Date().toISOString(),
          };
          saveUsers([...users, record]);
        }
        const session: DemoSession = {
          access_token: `demo-token-${record.id}`,
          token_type: "bearer",
          user: toDemoUser(record),
        };
        setCurrentSession(session, "SIGNED_IN");
        window.location.assign(options?.redirectTo || "/auth/callback");
        return { data: { provider: "google", url: options?.redirectTo || "/auth/callback" }, error: null };
      },

      async exchangeCodeForSession(_code: string) {
        const session = getCurrentSession();
        return { data: { session, user: session?.user ?? null }, error: null };
      },

      async updateUser({ data }: { data: Record<string, any> }) {
        const session = getCurrentSession();
        if (!session) {
          return { data: { user: null }, error: { message: "Not signed in." } };
        }
        const users = getUsers();
        const idx = users.findIndex((u) => u.id === session.user.id);
        const nextMeta = { ...(session.user.user_metadata || {}), ...data };
        if (idx >= 0) {
          users[idx] = { ...users[idx], user_metadata: nextMeta };
          saveUsers(users);
          upsertProfileFromUser(users[idx]);
        }
        const updatedUser: DemoUser = { ...session.user, user_metadata: nextMeta };
        setCurrentSession({ ...session, user: updatedUser }, "USER_UPDATED");
        return { data: { user: updatedUser }, error: null };
      },

      async signOut() {
        setCurrentSession(null, "SIGNED_OUT");
        return { error: null };
      },

      onAuthStateChange(callback: AuthListener) {
        listeners.add(callback);
        return {
          data: {
            subscription: {
              unsubscribe() {
                listeners.delete(callback);
              },
            },
          },
        };
      },
    },

    from(table: string) {
      return new DemoQueryBuilder(table);
    },

    storage: {
      from(bucket: string) {
        return {
          async upload(path: string, file: Blob) {
            try {
              const dataUrl = await readFileAsDataUrl(file);
              if (isBrowser()) {
                window.localStorage.setItem(`${STORAGE_PREFIX}${bucket}:${path}`, dataUrl);
              }
              return { data: { path }, error: null };
            } catch {
              return { data: null, error: { message: "Failed to process image file." } };
            }
          },
          getPublicUrl(path: string) {
            const stored = isBrowser()
              ? window.localStorage.getItem(`${STORAGE_PREFIX}${bucket}:${path}`)
              : null;
            return { data: { publicUrl: stored || "" } };
          },
        };
      },
    },

    async rpc(fnName: string, args: { uid?: string }) {
      const orders = getTable<Record<string, any>>("orders");
      const uid = args?.uid;
      if (fnName === "get_artisan_financials") {
        const released = orders
          .filter((o) => o.artisan_id === uid && o.order_status === "completed" && o.escrow_status === "released")
          .reduce((sum, o) => sum + Number(o.amount || 0), 0);
        const locked = orders
          .filter((o) => o.artisan_id === uid && o.escrow_status === "locked")
          .reduce((sum, o) => sum + Number(o.amount || 0), 0);
        return {
          data: { available_earnings: released, locked_escrow: locked, total_completed: released },
          error: null,
        };
      }
      if (fnName === "get_client_financials") {
        const locked = orders
          .filter((o) => o.client_id === uid && o.escrow_status === "locked")
          .reduce((sum, o) => sum + Number(o.amount || 0), 0);
        const spent = orders
          .filter((o) => o.client_id === uid && o.order_status === "completed")
          .reduce((sum, o) => sum + Number(o.amount || 0), 0);
        return { data: { locked_escrow: locked, total_spent: spent }, error: null };
      }
      return { data: null, error: null };
    },
  };
}
