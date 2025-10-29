"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { useSession, signOut, signIn } from "next-auth/react";
import { api } from "~/trpc/react";
import { toast } from "sonner";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "~/components/ui/dialog";
import { Button } from "~/components/ui/button";
import { Input } from "~/components/ui/input";
import { Label } from "~/components/ui/label";
import { Separator } from "~/components/ui/separator";
import { IconUser, IconLock } from "@tabler/icons-react";

interface EditProfileModalProps {
  open: boolean;
  onClose: () => void;
  user: {
    id: string;
    name: string;
    email: string;
    profile_picture_url?: string | null;
  };
}

export function EditProfileModal({ open, onClose, user }: EditProfileModalProps) {
  const router = useRouter();
  const { update: updateSession } = useSession();
  
  const [name, setName] = useState(user.name);
  const [email, setEmail] = useState(user.email);
  const [showPasswordSection, setShowPasswordSection] = useState(false);
  
  const [oldPassword, setOldPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");

  // Reset form when modal opens or user data changes
  useEffect(() => {
    if (open) {
      setName(user.name);
      setEmail(user.email);
      setShowPasswordSection(false);
      setOldPassword("");
      setNewPassword("");
      setConfirmPassword("");
    }
  }, [open, user.name, user.email]);

  const updateProfile = api.user.updateOwnProfile.useMutation({
    onSuccess: async () => {
      toast.success("Profil berhasil diperbarui");
      
      // Trigger session update - this will refetch user data from database via JWT callback
      await updateSession();
      
      // Close modal after session is updated
      onClose();
      
      // Refresh router to update server components
      router.refresh();
    },
    onError: (error) => {
      toast.error("Gagal memperbarui profil", {
        description: error.message,
      });
    },
  });

  const changePassword = api.user.changePassword.useMutation({
    onSuccess: () => {
      toast.success("Password berhasil diubah");
      setOldPassword("");
      setNewPassword("");
      setConfirmPassword("");
      setShowPasswordSection(false);
    },
    onError: (error) => {
      toast.error("Gagal mengubah password", {
        description: error.message,
      });
    },
  });

  const handleSubmitProfile = () => {
    updateProfile.mutate({
      full_name: name,
      email: email,
    });
  };

  const handleSubmitPassword = () => {
    if (newPassword !== confirmPassword) {
      toast.error("Password tidak cocok", {
        description: "Password baru dan konfirmasi tidak sama",
      });
      return;
    }

    changePassword.mutate({
      old_password: oldPassword,
      new_password: newPassword,
      confirm_password: confirmPassword,
    });
  };

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>Edit Profil</DialogTitle>
          <DialogDescription>
            Perbarui informasi profil Anda
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          {/* Profile Section */}
          <div className="space-y-3">
            <div>
              <Label htmlFor="name">Nama Lengkap</Label>
              <Input
                id="name"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Nama lengkap"
              />
            </div>
            <div>
              <Label htmlFor="email">Email</Label>
              <Input
                id="email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="email@example.com"
              />
            </div>
            <Button
              onClick={handleSubmitProfile}
              disabled={updateProfile.isPending}
              className="w-full"
            >
              <IconUser className="mr-2 h-4 w-4" />
              {updateProfile.isPending ? "Menyimpan..." : "Simpan Profil"}
            </Button>
          </div>

          <Separator />

          {/* Password Section */}
          <div className="space-y-3">
            {!showPasswordSection ? (
              <Button
                variant="outline"
                onClick={() => setShowPasswordSection(true)}
                className="w-full"
              >
                <IconLock className="mr-2 h-4 w-4" />
                Ubah Password
              </Button>
            ) : (
              <>
                <div>
                  <Label htmlFor="oldPassword">Password Lama</Label>
                  <Input
                    id="oldPassword"
                    type="password"
                    value={oldPassword}
                    onChange={(e) => setOldPassword(e.target.value)}
                    placeholder="Password lama"
                  />
                </div>
                <div>
                  <Label htmlFor="newPassword">Password Baru</Label>
                  <Input
                    id="newPassword"
                    type="password"
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    placeholder="Password baru (min 8 karakter)"
                  />
                </div>
                <div>
                  <Label htmlFor="confirmPassword">Konfirmasi Password</Label>
                  <Input
                    id="confirmPassword"
                    type="password"
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    placeholder="Konfirmasi password baru"
                  />
                </div>
                <div className="flex gap-2">
                  <Button
                    variant="outline"
                    onClick={() => {
                      setShowPasswordSection(false);
                      setOldPassword("");
                      setNewPassword("");
                      setConfirmPassword("");
                    }}
                    className="flex-1"
                  >
                    Batal
                  </Button>
                  <Button
                    onClick={handleSubmitPassword}
                    disabled={changePassword.isPending}
                    className="flex-1"
                  >
                    {changePassword.isPending ? "Menyimpan..." : "Ubah Password"}
                  </Button>
                </div>
              </>
            )}
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}