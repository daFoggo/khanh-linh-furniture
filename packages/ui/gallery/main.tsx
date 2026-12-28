import "./styles.css"

import { createRoot } from "react-dom/client"

import { Buttons } from "./buttons"
import { Choices } from "./choices"
import { Dashboard } from "./dashboard"
import { Fields } from "./fields"
import { Foundations } from "./foundations"
import { Overlays } from "./overlays"
import { Products } from "./products"
import { Site } from "./site"

function Gallery() {
  return (
    <main className="mx-auto flex flex-col gap-sec px-pad py-top">
      <h1 className="text-display">Trang mẫu</h1>
      <Foundations />
      <Buttons />
      <Fields />
      <Choices />
      <Products />
      <Site />
      <Overlays />
      <Dashboard />
    </main>
  )
}

const root = document.getElementById("root")
if (root) createRoot(root).render(<Gallery />)
