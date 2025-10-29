"use client";

import { useSession } from "next-auth/react";
import { ProfileModalProvider, useProfileModal } from "~/contexts/profile-modal-context";
import { EditProfileModal } from "~/components/profile/edit-profile-modal";

function DashboardModalRenderer() {
  const { data: session, status } = useSession();
  const { isOpen, closeModal } = useProfileModal();

  // Don't render if no session or loading
  if (status === "loading" || !session || !isOpen) {
    return null;
  }

  return (
    <EditProfileModal
      open={isOpen}
      onClose={closeModal}
      user={{
        id: session.user.id,
        name: session.user.name ?? "",
        email: session.user.email ?? "",
        profile_picture_url: session.user.image,
      }}
    />
  );
}

export function DashboardContentWrapper({ children }: { children: React.ReactNode }) {
  return (
    <ProfileModalProvider>
      {children}
      <DashboardModalRenderer />
    </ProfileModalProvider>
  );
}
