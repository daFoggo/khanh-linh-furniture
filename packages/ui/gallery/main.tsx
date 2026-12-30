import "./styles.css"

import { createRoot } from "react-dom/client"

import { Buttons } from "./buttons"
import { Choices } from "./choices"
import { Dashboard } from "./dashboard"
import { Features } from "./features"
import { Fields } from "./fields"
import { Foundations } from "./foundations"
import { Overlays } from "./overlays"
import { Products } from "./products"
import { Site } from "./site"
import { States } from "./states"

function Gallery() {
  return (
    <div className="mx-auto flex flex-col gap-sec px-pad py-top">
      <h1 className="text-display">Trang mẫu</h1>
      <Foundations />
      <Buttons />
      <Fields />
      <States />
      <div className="-mx-pad flex flex-col gap-sec bg-background px-pad py-sec">
        <Choices />
        <Products />
        <Features />
        <Site />
      </div>
      <Overlays />
      <Dashboard />
    </div>
  )
}

const root = document.getElementById("root")
if (root) createRoot(root).render(<Gallery />)
