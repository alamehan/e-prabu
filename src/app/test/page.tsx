import { Button } from "~/components/ui/button";
import { IconRocket } from "@tabler/icons-react";

export default function TestPage() {
  return (
    <div className="flex min-h-screen items-center justify-center">
      <Button>
        <IconRocket className="mr-2 h-4 w-4" />
        Setup Complete!
      </Button>
    </div>
  );
}