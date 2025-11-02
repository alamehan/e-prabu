"use client";

import { signOut, useSession } from "next-auth/react";
import { useRouter } from "next/navigation";
import { Avatar, AvatarFallback } from "~/components/ui/avatar";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "~/components/ui/dropdown-menu";
import { IconLogout, IconUser, IconBook } from "@tabler/icons-react";
import { useProfileModal } from "~/contexts/profile-modal-context";

export function UserMenu() {
  const { data: session } = useSession();
  const { openModal } = useProfileModal();
  const router = useRouter();
  
  if (!session?.user) {
    return null;
  }

  const user = session.user;
  const initials = user.name
    ?.split(" ")
    .map((n) => n[0])
    .join("")
    .toUpperCase() || "U";

  return (
    <DropdownMenu>
      <DropdownMenuTrigger className="flex items-center gap-3 rounded-lg px-3 py-2 hover:bg-slate-100">
        <Avatar className="h-8 w-8">
          <AvatarFallback>{initials}</AvatarFallback>
        </Avatar>
        <div className="flex flex-col items-start text-sm">
          <span className="font-medium">{user.name}</span>
          <span className="text-xs text-slate-500">{user.role.name}</span>
        </div>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-56">
        <DropdownMenuLabel>
          <div className="flex flex-col space-y-1">
            <p className="text-sm font-medium">{user.name}</p>
            <p className="text-xs text-slate-500">{user.email}</p>
          </div>
        </DropdownMenuLabel>
        <DropdownMenuSeparator />
        <DropdownMenuItem onClick={openModal}>
          <IconUser className="mr-2 h-4 w-4" />
          Edit Profil
        </DropdownMenuItem>
        <DropdownMenuItem onClick={() => router.push("/dashboard/user-guide")}>
          <IconBook className="mr-2 h-4 w-4" />
          Panduan Pengguna
        </DropdownMenuItem>
        <DropdownMenuItem onClick={() => window.open("/", "_blank")}>
          <IconBook className="mr-2 h-4 w-4" />
          Landing Page
        </DropdownMenuItem>
        <DropdownMenuSeparator />
        <DropdownMenuItem
          onClick={() => signOut({ callbackUrl: "/login" })}
          className="text-red-600"
        >
          <IconLogout className="mr-2 h-4 w-4" />
          Logout
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}