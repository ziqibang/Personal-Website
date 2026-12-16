import { useState } from 'react'
import Navbar from './components/Navbar.jsx'
import Sidebar from './components/Sidebar.jsx'
import About from './components/About.jsx'
import Research from './components/Research.jsx'
import Teaching from './components/Teaching.jsx'
import Projects from './components/Projects.jsx'
import Sketches from './components/Sketches.jsx'
import Honors from './components/Honors.jsx'
import Footer from './components/Footer.jsx'

export default function App() {
  // The id of the camera sketch that is running, if any. Everything else on the page pauses for it.
  const [cameraSketch, setCameraSketch] = useState(null)

  return (
    <>
      <Navbar />
      <div className="container layout">
        <Sidebar />
        <main>
          <About />
          <Research />
          <Teaching />
          <Projects paused={cameraSketch !== null} />
          <Sketches cameraSketch={cameraSketch} setCameraSketch={setCameraSketch} />
          <Honors />
        </main>
      </div>
      <Footer />
    </>
  )
}
