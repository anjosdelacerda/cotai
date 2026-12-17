import PainelLayout from "@/components/layout/PainelLayout";

export default function LayoutPainel({ children }: LayoutProps<"/">) {
  return <PainelLayout>{children}</PainelLayout>;
}
