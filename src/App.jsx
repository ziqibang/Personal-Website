import Navbar from './components/Navbar.jsx'
import Sidebar from './components/Sidebar.jsx'
import About from './components/About.jsx'
import Projects from './components/Projects.jsx'
import Footer from './components/Footer.jsx'

export default function App() {
  return (
    <>
      <Navbar />
      <div className="container layout">
        <Sidebar />
        <main>
          <About />
          <Projects />
        </main>
      </div>
      <Footer />
    </>
  )
}
