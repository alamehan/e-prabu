"use client";

import { useEffect, useState } from "react";
import { useSession } from "next-auth/react";
import { useRouter } from "next/navigation";
import { EditProfileModal } from "~/components/profile/edit-profile-modal";

export default function EditProfileModalPage() {
  const { data: session, status } = useSession();
  const router = useRouter();
  const [open, setOpen] = useState(true);

  useEffect(() => {
    if (status === "unauthenticated") {
      router.push("/login");
    }
  }, [status, router]);

  if (status === "loading" || !session) {
    return null;
  }

  return (
    <EditProfileModal
      open={open}
      onClose={() => {
        setOpen(false);
        router.back();
      }}
      user={{
        id: session.user.id,
        name: session.user.name ?? "",
        email: session.user.email ?? "",
        profile_picture_url: session.user.image,
      }}
    />
  );
}
