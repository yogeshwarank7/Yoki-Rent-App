"use client";
import { GSAPFlairButton } from "./GSAPFlairButton";
import { useEffect, useRef, useState } from "react";
import Link from "./navigation";
import { useSearchParams } from "next/navigation";
import {
  MessageCircle,
  Send,
  ChevronLeft,
  ArrowUpRight,
  MessagesSquare,
  MapPin,
  SquarePen,
} from "lucide-react";
import { Avatar, useMarket, conversation, product } from "./shell";
import { useNearby } from "./nearby";
import { regionalStock, acrossIndia } from "./markets";
import { money, Message } from "./model";
export function Messages() {
  const { s, user, items, catalog, update, owner, store } = useMarket();
  const id = useSearchParams().get("id");
  const [filter, search] = useState("");
  const [typing, set] = useState("");
  const chat = useRef<HTMLDivElement>(null);
  const messages = s.messages.filter((m) => m.user === (user?.id ?? -1));
  const threads = Array.from(
    new Set([...(id ? [id] : []), ...messages.map((m) => m.id).reverse()]),
  ).flatMap((k) => catalog.find((i) => i.id === k) || []);
  const i = threads[0];
  useEffect(() => {
    if (user?.id === 0) update({ unread: false });
  }, []);
  useEffect(() => {
    if (chat.current) chat.current.scrollTop = chat.current.scrollHeight;
  }, [i?.id, s.messages, typing]);
  function send(body: string) {
    if (!body.trim() || !i || !s.allowMessages || typing === i.id) return;
    const time = () =>
      new Date().toLocaleTimeString("en-IN", {
        hour: "2-digit",
        minute: "2-digit",
      });
    function append(reply: string, mine: boolean) {
      const msg: Message = {
        id: i.id,
        user: user?.id ?? -1,
        body: reply,
        mine,
        time: time(),
      };
      update({ messages: [...store.getState().messages, msg] });
    }
    append(body, true);
    set(i.id);
    setTimeout(() => {
      if (
        !store.getState().allowMessages ||
        (user && !store.getState().users.some((u) => u.id === user.id)) ||
        !store.getState().users.some((u) => u.id === i.owner)
      ) {
        set("");
        return;
      }
      append(
        /price|cost|rate|rent/i.test(body)
          ? "It’s " +
              money(i.price) +
              " per day. You can select dates on the listing to see the total."
          : /pickup|where|location/i.test(body)
            ? "Pickup is in " +
              i.area +
              ", " +
              i.city +
              ". What time works for you?"
            : /available|date/i.test(body)
              ? "All available dates are shown on the rental calendar. Which days would you like?"
              : "Thanks for reaching out about the " +
                i.title +
                ". What dates did you have in mind?",
        false,
      );
      set((current) => (current === i.id ? "" : current));
    }, 1100);
  }
  const matches = threads.filter((t) =>
    (t.title + " " + owner(t.owner).name)
      .toLowerCase()
      .includes(filter.trim().toLowerCase()),
  );
  const { local, stock, nearest, resolving } = useNearby(s.city);
  const localHosts = local.filter((t) => t.owner !== user?.id).slice(0, 4);
  const nearby = localHosts.length
    ? localHosts
    : nearest.length
      ? regionalStock(stock, nearest, (t) => t.owner !== user?.id, 4).rows
      : resolving
        ? []
        : acrossIndia(stock, (t) => t.owner !== user?.id, 4);
  if (!i || !s.allowMessages)
    return (
      <main className="wrap startChat">
        <div className="line">
          <span className="chatMark">
            <MessagesSquare />
          </span>
          <h1>Messages</h1>
        </div>
        {!s.allowMessages ? (
          <p>Messaging is paused by the marketplace.</p>
        ) : (
          <>
            <p>
              No conversations yet. Ask an owner about dates, pickup or pricing
              to get started.
            </p>
            {nearby.length > 0 && (
              <>
                <div className="between">
                  <h3>Start a conversation</h3>
                  <span className="line">
                    <MapPin size={15} />
                    {localHosts.length
                      ? s.city
                      : nearest.length
                        ? "Closest pickups"
                        : "Across India"}
                  </span>
                </div>
                <div className="chatOffers">
                  {nearby.map((t, k) => (
                    <Link
                      className="box"
                      key={t.id}
                      style={{ animationDelay: k * 75 + "ms" }}
                      href={conversation(t.id)}
                    >
                      <img src={t.image} alt="" />
                      <div>
                        <h3>{t.title}</h3>
                        <small>
                          {money(t.price)} / day ·{" "}
                          {localHosts.length ? t.area : t.city}
                        </small>
                        <div className="line">
                          <Avatar user={owner(t.owner)} />
                          <b>{owner(t.owner).name}</b>
                          <MessageCircle size={20} />
                        </div>
                      </div>
                    </Link>
                  ))}
                </div>
              </>
            )}
          </>
        )}
        <GSAPFlairButton className="btn" href="/">
          Explore rentals <ArrowUpRight size={18} />
        </GSAPFlairButton>
      </main>
    );
  return (
    <main className="wrap inboxPage">
      <section className={"inbox " + (id ? "reading" : "")}>
        <aside>
          <div className="between">
            <h2>Messages</h2>
            <button
              type="button"
              className="icon"
              aria-label="New message"
              onClick={() => {
                search("");
                const el = document.querySelector<HTMLInputElement>(
                  '.inbox input[type="search"]',
                );
                el?.focus();
              }}
            >
              <SquarePen size={19} />
            </button>
          </div>
          <input
            type="search"
            placeholder="Search conversations"
            value={filter}
            onChange={(e) => search(e.target.value)}
          />
          {matches.map((t) => {
            const contact = owner(t.owner);
            const last = messages.filter((m) => m.id === t.id).at(-1);
            return (
              <Link
                className={"thread " + (t === i ? "selected" : "")}
                href={conversation(t.id)}
                key={t.id}
              >
                <Avatar user={contact} />
                <div>
                  <div className="between">
                    <b>{contact.name}</b>
                    <small>{last?.time}</small>
                  </div>
                  <p>{t.title}</p>
                  <small className="truncate">
                    {last?.body || "Start a conversation"}
                  </small>
                </div>
              </Link>
            );
          })}
          {!matches.length && (
            <p>
              No matching conversations.{" "}
              <GSAPFlairButton
                variant="control"
                className="link"
                onClick={() => search("")}
              >
                Clear search
              </GSAPFlairButton>
            </p>
          )}
        </aside>
        <section className="conversation" key={i.id}>
          <div className="line">
            <Link
              href="/messages/"
              className="back"
              aria-label="All conversations"
            >
              <ChevronLeft />
            </Link>
            <Avatar user={owner(i.owner)} />
            <div>
              <b>{owner(i.owner).name}</b>
              <small>Vendor · Simulated chat</small>
            </div>
          </div>
          <Link className="line preview" href={product(i.id)}>
            <img src={i.image} alt="" />
            <div className="grow">
              <b>{i.title}</b>
              <small>{money(i.price)} / day</small>
            </div>
            <span className="link">View item</span>
          </Link>
          <div className="chat" ref={chat} aria-live="polite">
            {!messages.some((m) => m.id === i.id) && (
              <section className="starters">
                <Avatar user={owner(i.owner)} />
                <h3>
                  Ask {owner(i.owner).name.split(" ")[0]} about this rental
                </h3>
                <div className="line">
                  {[
                    "Which dates are available?",
                    "Where is pickup?",
                    "What’s the daily rate?",
                  ].map((q) => (
                    <GSAPFlairButton
                      variant="control"
                      key={q}
                      onClick={() => send(q)}
                    >
                      {q}
                    </GSAPFlairButton>
                  ))}
                </div>
              </section>
            )}
            {messages
              .filter((m) => m.id === i.id)
              .map((m, k) => (
                <div key={k} className={m.mine ? "mine" : ""}>
                  {m.body}
                  <small>{m.time}</small>
                </div>
              ))}
            {typing === i.id && (
              <span className="dots" role="status" aria-label="Typing">
                <i />
                <i />
                <i />
              </span>
            )}
          </div>
          <form
            className="line"
            onSubmit={(e) => {
              e.preventDefault();
              if (typing === i.id) return;
              send(String(new FormData(e.currentTarget).get("message")));
              e.currentTarget.reset();
            }}
          >
            <input
              name="message"
              placeholder="Write a message…"
              maxLength={500}
              required
            />
            <button
              type="submit"
              disabled={typing === i.id}
              aria-label="Send"
              style={{
                background: "#007652",
                color: "#ffffff",
                borderRadius: "50%",
                width: "42px",
                height: "42px",
                minWidth: "42px",
                padding: 0,
                display: "grid",
                placeItems: "center",
                border: "none",
                flexShrink: 0,
                cursor: "pointer",
              }}
            >
              <Send size={18} strokeWidth={2.2} color="#ffffff" />
            </button>
          </form>
        </section>
      </section>
    </main>
  );
}
