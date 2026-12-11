import type { Metadata } from "next";
import { Library } from "../_components/library";

export const metadata: Metadata = { title: "Biblioteca" };

export default function BibliotecaPage() {
  return <Library />;
}
