"use client";
import { useState, type FormEvent } from "react";
import { MessageError } from "./motion";
export function useValidation() {
  const [errors, show] = useState<Record<string, string>>({});
  function validate(e: FormEvent<HTMLFormElement>) {
    const form = e.currentTarget;
    const errors: Record<string, string> = {};
    let first: HTMLElement | undefined;
    for (const field of Array.from(form.elements)) {
      if (
        !(
          field instanceof HTMLInputElement ||
          field instanceof HTMLTextAreaElement
        ) ||
        !field.name ||
        field.disabled
      )
        continue;
      const value = field.value.trim(),
        key = field.name;
      let message = "";
      if (field.required && !value)
        message =
          (
            {
              name: "Enter your full name.",
              email: "Enter your email address.",
              password: "Enter your password.",
              confirm: "Repeat your password.",
              title: "Enter the item name.",
              price: "Enter the daily rental price.",
              description: "Describe the item and included accessories.",
              area: "Enter a pickup neighbourhood.",
              body: "Write a few words about the rental.",
            } as Record<string, string>
          )[key] ?? "Complete this field.";
      else if (key === "email" && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value))
        message = "Use an email like name@example.com.";
      else if (key === "password" && field.value.length < 8)
        message = "Use at least 8 characters.";
      else if (
        key === "confirm" &&
        field.value !== new FormData(form).get("password")
      )
        message = "Passwords do not match.";
      else if (
        key === "phone" &&
        value &&
        !/^(?:\+?91)?[6-9]\d{9}$/.test(value.replace(/[\s-]/g, ""))
      )
        message = "Enter a 10-digit Indian mobile number.";
      else if (
        key === "price" &&
        (!Number.isInteger(+value) || +value < 1 || +value > 1000000)
      )
        message = "Use a whole amount from ₹1 to ₹10,00,000.";
      else if (!field.validity.valid) message = field.validationMessage;
      if (message) {
        errors[key] = message;
        first ??= field;
      }
    }
    show(errors);
    first?.focus();
    return !first;
  }
  function field(name: string) {
    return {
      name,
      "aria-invalid": !!errors[name],
      "aria-describedby": errors[name] ? "error-" + name : undefined,
      onInput: () => {
        if (errors[name]) show((prev) => ({ ...prev, [name]: "" }));
      },
    };
  }
  function message(name: string) {
    return errors[name] ? (
      <span id={"error-" + name} className="fieldError">
        <MessageError text={errors[name]} />
      </span>
    ) : null;
  }
  return { validate, field, message, clear: () => show({}) };
}
