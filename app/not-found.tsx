import type { Metadata } from "next"
import { NotFoundAscii } from "@/components/not-found-ascii"

export const metadata: Metadata = {
  title: "error 404",
  description: "whoops, can't go there ;P",
}

export default function NotFound() {
  return <NotFoundAscii />
}
