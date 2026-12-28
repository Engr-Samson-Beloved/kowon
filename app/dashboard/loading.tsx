import CoinLoader from "@/components/coin-loader";

export default function DashboardLoading() {
  return (
    <main className="min-h-[55vh] flex items-center justify-center px-4" aria-busy="true" aria-live="polite">
      <CoinLoader label="Opening your workspace" size={54} />
    </main>
  );
}
