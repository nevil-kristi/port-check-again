import { useState } from "react";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Button } from "./ui/button";

type Status = "idle" | "loading" | "success" | "error";

const ContactForm = () => {
  const [status, setStatus] = useState<Status>("idle");
  const [errorMsg, setErrorMsg] = useState("");

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setStatus("loading");
    setErrorMsg("");

    const form = e.currentTarget;
    const formData = new FormData(form);
    const name = formData.get("name") as string;
    const SenderEmail = formData.get("SenderEmail") as string;
    const message = formData.get("message") as string;

    try {
      const res = await fetch("/api/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, senderEmail: SenderEmail, message }),
      });

      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        throw new Error(data.error || "Failed to send message.");
      }

      setStatus("success");
      form.reset();
    } catch (err: unknown) {
      setStatus("error");
      setErrorMsg(err instanceof Error ? err.message : "Something went wrong.");
    }
  };

  return (
    <Card>
      <form onSubmit={handleSubmit}>
        <CardHeader>
          <CardTitle className="icon_underline">Send me a mail.</CardTitle>
          <CardDescription>
            {status === "success"
              ? "Message sent! I'll get back to you soon."
              : "Fill in the form below and I'll get back to you."}
          </CardDescription>
        </CardHeader>
        {status !== "success" && (
          <CardContent>
            <div className="grid w-full max-w-sm items-center gap-1.5 mt-2">
              <Label htmlFor="name">Name</Label>
              <Input
                type="text"
                name="name"
                required
                placeholder="Enter your name"
                disabled={status === "loading"}
              />
            </div>
            <div className="grid w-full max-w-sm items-center gap-1.5 mt-2">
              <Label htmlFor="email">Email</Label>
              <Input
                type="email"
                name="SenderEmail"
                required
                placeholder="Enter your email"
                disabled={status === "loading"}
              />
            </div>
            <div className="grid w-full max-w-sm items-center gap-1.5 mt-2">
              <Label htmlFor="message">Your Message</Label>
              <textarea
                placeholder="Your message here..."
                name="message"
                required
                disabled={status === "loading"}
                className="resize-none flex min-h-[80px] w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
              />
            </div>
            {status === "error" && (
              <p className="text-destructive text-sm mt-2">{errorMsg}</p>
            )}
          </CardContent>
        )}
        {status !== "success" && (
          <CardFooter>
            <Button type="submit" className="w-full" disabled={status === "loading"}>
              {status === "loading" ? "Sending..." : "Submit"}
            </Button>
          </CardFooter>
        )}
      </form>
    </Card>
  );
};

export default ContactForm;
