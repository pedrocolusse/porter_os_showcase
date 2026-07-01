"use client"

import { useState, useEffect } from "react"
import { useRouter } from "next/navigation"
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { UserCircle } from "lucide-react"

const DISMISSED_KEY = "profile-popup-dismissed"

export function ProfileCompletePopup() {
  const router = useRouter()
  const [open, setOpen] = useState(false)

  useEffect(() => {
    if (localStorage.getItem(DISMISSED_KEY)) return

    fetch("/api/profile")
      .then((res) => res.json())
      .then((data) => {
        if (data.error) return
        const incomplete = !data.phone || !data.birthday || !data.city || !data.department
        if (incomplete) setOpen(true)
      })
      .catch(() => {})
  }, [])

  const handleDismiss = () => {
    localStorage.setItem(DISMISSED_KEY, "true")
    setOpen(false)
  }

  const handleGoToProfile = () => {
    localStorage.setItem(DISMISSED_KEY, "true")
    setOpen(false)
    router.push("/perfil")
  }

  return (
    <Dialog open={open} onOpenChange={(value) => { if (!value) handleDismiss() }}>
      <DialogContent showCloseButton={false}>
        <DialogHeader>
          <div className="flex justify-center mb-2">
            <UserCircle className="w-12 h-12 text-primary" />
          </div>
          <DialogTitle className="text-center">Complete seu Perfil</DialogTitle>
          <DialogDescription className="text-center">
            Bem-vindo ao PorterOS! Para uma melhor experiência, complete as informações do seu perfil como telefone, data de nascimento, cidade e departamento.
          </DialogDescription>
        </DialogHeader>
        <DialogFooter className="sm:justify-center gap-2 pt-2">
          <Button onClick={handleGoToProfile}>
            Completar Perfil
          </Button>
          <Button variant="outline" onClick={handleDismiss}>
            Depois
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
