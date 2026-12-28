import "./styles.css"

import { createRoot } from "react-dom/client"

import { Buttons } from "./buttons"
import { Foundations } from "./foundations"

function Gallery() {
  return (
    <main className="mx-auto flex flex-col gap-sec px-pad py-top">
      <h1 className="text-display">Trang mẫu</h1>
      <Foundations />
      <Buttons />
    </main>
  )
}

const root = document.getElementById("root")
if (root) createRoot(root).render(<Gallery />)
