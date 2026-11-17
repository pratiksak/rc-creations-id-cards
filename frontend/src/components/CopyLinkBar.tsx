import { useState } from "react";
import { Check, Copy, Link2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";

interface CopyLinkBarProps {
  code: string;
  testIdPrefix?: string;
}

export function CopyLinkBar({ code, testIdPrefix = "copy-fill-link" }: CopyLinkBarProps) {
  const [copied, setCopied] = useState(false);
  const url = `${window.location.origin}/fill/${code}`;

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(url);
    } catch {
      const el = document.createElement("textarea");
      el.value = url;
      document.body.appendChild(el);
      el.select();
      document.execCommand("copy");
      el.remove();
    }
    setCopied(true);
    toast.success("Fill link copied — share it with the school staff");
    window.setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="flex items-center gap-2 rounded-lg border bg-slate-50 px-3 py-1.5">
      <Link2 className="size-4 shrink-0 text-blue-900" />
      <code className="min-w-0 flex-1 truncate text-xs text-slate-600" data-testid={`${testIdPrefix}-url`}>
        {url}
      </code>
      <Button
        type="button"
        size="sm"
        variant={copied ? "secondary" : "outline"}
        onClick={handleCopy}
        data-testid={`${testIdPrefix}-btn`}
      >
        {copied ? <Check className="size-4 text-green-600" /> : <Copy className="size-4" />}
        {copied ? "Copied" : "Copy"}
      </Button>
    </div>
  );
}
