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
  return (
    <>
      <Navbar />
      <div className="container layout">
        <Sidebar />
        <main>
          <About />
          <Research />
          <Teaching />
          <Projects />
          <Sketches />
          <Honors />
        </main>
      </div>
      <Footer />
    </>
  )
}
