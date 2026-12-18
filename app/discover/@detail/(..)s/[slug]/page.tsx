import DetailPanel from "@/components/discovery/detail-panel";
import DetailPage from "@/app/s/[slug]/page";
export default function InterceptedDetail(props: { params: Promise<{ slug: string }> }) {
  return <DetailPanel><DetailPage {...props}/></DetailPanel>;
}
