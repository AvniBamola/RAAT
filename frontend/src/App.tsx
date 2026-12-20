import { useEffect, useState } from "react"
import Shift from "./components/Shift"
import WinterLanding from "./components/WinterLanding"

function App() {
  const [started, setStarted] = useState(
    () => /^#ticket=[a-f0-9]{16}$/i.test(window.location.hash)
  )

  useEffect(() => {
    function handleTicket() {
      if (/^#ticket=[a-f0-9]{16}$/i.test(window.location.hash)) {
        setStarted(true)
      }
    }

    window.addEventListener("hashchange", handleTicket)

    return () => {
      window.removeEventListener("hashchange", handleTicket)
    }
  }, [])

  if (started) {
    return <Shift onBack={() => setStarted(false)} />
  }

  return <WinterLanding onStart={() => setStarted(true)} />
}

export default App