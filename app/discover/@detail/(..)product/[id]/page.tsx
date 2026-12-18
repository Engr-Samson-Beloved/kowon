import DetailPanel from "@/components/discovery/detail-panel";
import DetailPage from "@/app/product/[id]/page";
export default function InterceptedDetail(props: { params: Promise<{ id: string }> }) {
  return <DetailPanel><DetailPage {...props}/></DetailPanel>;
}
