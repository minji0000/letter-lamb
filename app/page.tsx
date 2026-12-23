"use client";

import React, { useEffect, useState } from "react";
import {
 Mail,
 LockKeyhole,
 Link2,
 Copy,
 Check,
 LogOut,
 Send,
 Heart,
 Eye,
 EyeOff,
 Trash2,
 RefreshCw,
 ExternalLink
} from "lucide-react";

type Account = {
 username: string;
 nickname: string;
 link: string;
};

type Letter = {
 id: string;
 sender: string;
 body: string;
 created_at: number;
};

type Inbox = {
 account: Account | null;
 count?: number;
 letters?: Letter[];
};

type Recipient = {
 nickname: string;
 link: string;
};

const api = "/api/letters";

async function read(link?: string): Promise<Inbox & { recipient: Recipient }> {
 const r = await fetch(
     api + (link ? "?link=" + encodeURIComponent(link) : ""),
     { cache: "no-store" }
 );

 const d = await r.json() as Inbox & {
  recipient: Recipient;
  error?: string;
 };

 if (!r.ok) {
  throw new Error(d.error || "잠시 후 다시 시도해 주세요.");
 }

 return d;
}

async function write(payload: object) {
 const r = await fetch(api, {
  method: "POST",
  headers: { "Content-Type": "application/json" },
  body: JSON.stringify(payload)
 });

 const d = await r.json() as {
  ok?: boolean;
  error?: string;
 };

 if (!r.ok) {
  throw new Error(d.error || "잠시 후 다시 시도해 주세요.");
 }

 return d;
}

const ago = (n: number) =>
    new Intl.DateTimeFormat("ko-KR", {
     timeZone: "Asia/Seoul",
     month: "long",
     day: "numeric",
     year: "numeric",
     hour: "numeric",
     minute: "2-digit"
    }).format(new Date(n));

function Mascot({ small = false }: { small?: boolean }) {
 return (
     <div
         className={"mascot" + (small ? " mascot-small" : "")}
         aria-hidden="true"
     >
      <img
          src="/letter-lamb.webp"
          alt=""
          width={512}
          height={512}
      />
     </div>
 );
}

function Brand() {
 return (
     <a className="logo" href="/">
            <span className="logo-mark">
                <img
                    src="/letter-lamb.webp"
                    alt=""
                    width={44}
                    height={44}
                />
            </span>
      <span>
                소곤소곤
                <span className="logo-sub">SECRET GUESTBOOK</span>
            </span>
     </a>
 );
}

function Privacy() {
 return (
     <div className="privacy">
      <LockKeyhole size={15} />
      쪽지는 방명록 주인만 볼 수 있어요.
     </div>
 );
}

function Password({
                   value,
                   setValue,
                   signup
                  }: {
 value: string;
 setValue: (v: string) => void;
 signup: boolean;
}) {
 const [show, setShow] = useState(false);

 return (
     <label className="field">
      비밀번호
      <div className="password">
       <input
           required
           minLength={8}
           maxLength={128}
           type={show ? "text" : "password"}
           placeholder={
            signup
                ? "8자 이상 입력해 주세요"
                : "비밀번호를 입력해 주세요"
           }
           autoComplete={
            signup ? "new-password" : "current-password"
           }
           value={value}
           onChange={e => setValue(e.target.value)}
       />
       <button
           type="button"
           aria-label={show ? "비밀번호 숨기기" : "비밀번호 보기"}
           onClick={() => setShow(!show)}
       >
        {show ? <EyeOff size={18} /> : <Eye size={18} />}
       </button>
      </div>
     </label>
 );
}

export default function Page() {
 const [state, setState] = useState<Inbox | null>(null);
 const [recipient, setRecipient] = useState<Recipient | null>(null);
 const [guest, setGuest] = useState(false);
 const [loading, setLoading] = useState(true);
 const [error, setError] = useState("");
 const [busy, setBusy] = useState(false);
 const [mode, setMode] = useState<"signup" | "login">("signup");

 const [username, setUsername] = useState("");
 const [password, setPassword] = useState("");
 const [nickname, setNickname] = useState("");
 const [sender, setSender] = useState("");
 const [body, setBody] = useState("");

 const [sent, setSent] = useState(false);
 const [copied, setCopied] = useState(false);
 const [confirmDelete, setConfirmDelete] = useState<string | null>(null);
 const [view, setView] = useState<Letter | null>(null);
 const [share, setShare] = useState("");

 async function refresh() {
  const d = await read();
  setState(d);
  return d;
 }

 useEffect(() => {
  const link = new URLSearchParams(window.location.search).get("to");

  if (link !== null) {
   setGuest(true);
   setShare(link);

   read(link)
       .then(d => setRecipient(d.recipient))
       .catch(e => setError(e.message))
       .finally(() => setLoading(false));
  } else {
   refresh()
       .catch(e => setError(e.message))
       .finally(() => setLoading(false));
  }
 }, []);

 useEffect(() => {
  if (state?.account) {
   setShare(
       window.location.origin + "/?to=" + state.account.link
   );
  }
 }, [state?.account?.link]);

 async function submitAuth(e: React.FormEvent) {
  e.preventDefault();
  setError("");
  setBusy(true);

  try {
   await write({
    op: mode,
    username,
    password,
    nickname
   });

   await refresh();
   setPassword("");
  } catch (e) {
   setError((e as Error).message);
  } finally {
   setBusy(false);
  }
 }

 async function copy() {
  try {
   await navigator.clipboard.writeText(share);
   setCopied(true);
   setTimeout(() => setCopied(false), 1800);
  } catch {
   setError("복사가 안 되면 링크를 직접 선택해 복사해 주세요.");
  }
 }

 async function shareLink() {
  if (navigator.share) {
   try {
    await navigator.share({
     title: "소곤소곤 · " + inbox?.nickname + "님의 방명록",
     text: "나에게 비밀 쪽지를 남겨줘!",
     url: share
    });
   } catch (e) {
    if ((e as Error).name !== "AbortError") {
     await copy();
    }
   }
  } else {
   await copy();
  }
 }

 async function send(e: React.FormEvent) {
  e.preventDefault();
  setError("");
  setBusy(true);

  try {
   await write({
    op: "send",
    link: recipient!.link,
    sender,
    body
   });

   setSent(true);
   setBody("");
   setSender("");
  } catch (e) {
   setError((e as Error).message);
  } finally {
   setBusy(false);
  }
 }

 async function signOut() {
  setBusy(true);

  try {
   await write({ op: "logout" });
   setState({ account: null });
   setMode("login");
   setError("");
  } catch (e) {
   setError((e as Error).message);
  } finally {
   setBusy(false);
  }
 }

 async function remove(id: string) {
  setBusy(true);

  try {
   await write({ op: "delete", id });
   await refresh();
   setView(null);
   setConfirmDelete(null);
  } catch (e) {
   setError((e as Error).message);
  } finally {
   setBusy(false);
  }
 }

 const inbox = state?.account;

 return (
     <div className="site">
      <header className="header">
       <div className="nav">
        <Brand />

        {inbox && !guest ? (
            <button
                className="quiet"
                disabled={busy}
                onClick={signOut}
            >
             <LogOut size={17} />
             로그아웃
            </button>
        ) : (
            <div className="header-note">
             <LockKeyhole size={14} />
             오직 너에게만
            </div>
        )}
       </div>
      </header>

      <main className={inbox && !guest ? "main dashboard-main" : "main"}>
       {loading ? (
           <div className="loading">
            <div className="loader" />
            편지함을 준비하고 있어요…
           </div>
       ) : guest ? (
           <section className="guest-wrap">
            <div className="guest-intro">
             <Mascot small />

             <h1>
              {recipient ? (
                  <>
                   <em>{recipient.nickname}</em> 님에게
                  </>
              ) : (
                  "비밀 방명록"
              )}
             </h1>

             <p>
              평소 전하지 못했던 작은 마음을 남겨 보세요.
             </p>
            </div>

            <div className="card guest-card">
             {recipient ? (
                 sent ? (
                     <div className="success">
                      <Mascot small />
                      <h2>쪽지가 도착했어요!</h2>

                      <p>
                       당신의 마음이 {recipient.nickname} 님에게
                       <br />
                       조용히 전달되었어요.
                      </p>

                      <button
                          className="primary"
                          onClick={() => {
                           setSent(false);
                           setError("");
                          }}
                      >
                       쪽지 한 번 더 남기기
                      </button>

                      <a href="/" className="text-link">
                       나도 방명록 만들기
                      </a>
                     </div>
                 ) : (
                     <form onSubmit={send}>
                      <div className="card-title">
                       <h2>쪽지 남기기</h2>
                       <p>
                        로그인 없이 마음을 전할 수 있어요.
                       </p>
                      </div>

                      <label className="field">
                       보내는 이름
                       <span className="optional">선택</span>

                       <input
                           maxLength={25}
                           value={sender}
                           onChange={e => setSender(e.target.value)}
                           placeholder="익명으로 남겨도 좋아요"
                       />
                      </label>

                      <label className="field">
                       쪽지
                       <textarea
                           required
                           value={body}
                           onChange={e => setBody(e.target.value)}
                           maxLength={1000}
                           placeholder="하고 싶은 이야기를 자유롭게 적어 주세요."
                           rows={6}
                       />
                      </label>

                      <div className="counter">
                       {body.length} / 1,000
                      </div>

                      {error && (
                          <p className="error" role="alert">
                           {error}
                          </p>
                      )}

                      <button
                          className="primary"
                          disabled={busy || !body.trim()}
                      >
                       <Send size={17} />
                       {busy
                           ? "보내는 중…"
                           : "비밀 쪽지 보내기"}
                      </button>

                      <Privacy />
                     </form>
                 )
             ) : (
                 <div className="success">
                  <h2>편지함을 찾지 못했어요</h2>
                  <p>
                   {error || "공유받은 링크를 다시 확인해 주세요."}
                  </p>
                  <a href="/" className="primary">
                   처음으로
                  </a>
                 </div>
             )}
            </div>
           </section>
       ) : inbox ? (
           <div className="dashboard">
            <div className="dash-welcome">
             <div>
              <h1>
               <em>{inbox.nickname}</em> 님의 방명록
              </h1>
              <p>
               나에게 도착한 마음을 조용히 모아 두는 곳.
              </p>
             </div>

             <Mascot small />
            </div>

            <div className="dash-grid">
             <section className="card share-card">
              <div className="share-icon">
               <Link2 size={22} />
              </div>

              <h2>내 방명록 공유하기</h2>
              <p>
               이 링크를 받은 친구는 로그인 없이 쪽지를 남길 수 있어요.
              </p>

              <div className="link-box">
               <input
                   aria-label="내 방명록 링크"
                   readOnly
                   value={share}
                   onFocus={e => e.target.select()}
               />

               <button
                   onClick={copy}
                   aria-label="링크 복사"
               >
                {copied ? (
                    <Check size={18} />
                ) : (
                    <Copy size={18} />
                )}
               </button>
              </div>

              <button
                  className="primary"
                  onClick={shareLink}
              >
               {copied ? (
                   <Check size={17} />
               ) : (
                   <Link2 size={17} />
               )}

               {copied ? "복사되었어요" : "링크 공유하기"}
              </button>

              <a
                  className="preview"
                  href={share}
                  target="_blank"
                  rel="noopener noreferrer"
              >
               <ExternalLink size={15} />
               친구에게 보이는 화면 확인
              </a>
             </section>

             <section className="card count-card">
              <div className="count-icon">
               <Mail size={27} />
              </div>

              <p>도착한 쪽지</p>

              <div className="count-number">
               {state?.count ?? 0}
               <span>통</span>
              </div>

              <Privacy />
             </section>
            </div>

            <section className="inbox">
             <div className="inbox-heading">
              <div>
               <h2>
                받은 쪽지 <span>{state?.count ?? 0}</span>
               </h2>
               <p>나에게만 전해진 마음</p>
              </div>

              <button
                  className="quiet"
                  onClick={() => {
                   setError("");
                   refresh().catch(e => setError(e.message));
                  }}
              >
               <RefreshCw size={15} />
               새로고침
              </button>
             </div>

             {error && (
                 <p className="error" role="alert">
                  {error}
                 </p>
             )}

             {(state?.letters ?? []).length === 0 ? (
                 <div className="empty">
                  <Mascot small />
                  <h3>아직 도착한 쪽지가 없어요.</h3>
                  <p>
                   친구에게 방명록 링크를 공유해 보세요!
                  </p>
                 </div>
             ) : (
                 <div className="letter-grid">
                  {state!.letters!.map((l, i) => (
                      <button
                          className="letter-card"
                          onClick={() => setView(l)}
                          key={l.id}
                      >
                       <div className={"letter-icon tone-" + (i % 3)}>
                        <Mail size={21} />
                       </div>

                       <div className="letter-meta">
                        <span>From. {l.sender}</span>
                        <time>{ago(l.created_at)}</time>
                       </div>

                       <p>{l.body}</p>

                       <span className="letter-open">
                                                쪽지 읽기
                                            </span>
                      </button>
                  ))}
                 </div>
             )}
            </section>

            {view && (
                <div
                    className="modal-backdrop"
                    role="presentation"
                    onClick={() => {
                     setView(null);
                     setConfirmDelete(null);
                    }}
                >
                 <div
                     role="dialog"
                     aria-modal="true"
                     aria-label="받은 쪽지"
                     className="modal card"
                     onClick={e => e.stopPropagation()}
                 >
                  <div className="modal-top">
                   <span>FROM. {view.sender}</span>

                   <button
                       className="close"
                       onClick={() => {
                        setView(null);
                        setConfirmDelete(null);
                       }}
                       aria-label="닫기"
                   >
                    ×
                   </button>
                  </div>

                  <time>{ago(view.created_at)}</time>

                  <div className="letter-body">
                   {view.body}
                  </div>

                  {confirmDelete === view.id ? (
                      <div className="delete-confirm">
                       <p>
                        이 쪽지를 삭제할까요?
                        삭제 후에는 복구할 수 없어요.
                       </p>

                       <button
                           className="quiet"
                           onClick={() => setConfirmDelete(null)}
                       >
                        취소
                       </button>

                       <button
                           className="danger"
                           disabled={busy}
                           onClick={() => remove(view.id)}
                       >
                        삭제하기
                       </button>
                      </div>
                  ) : (
                      <button
                          className="quiet delete"
                          onClick={() => setConfirmDelete(view.id)}
                      >
                       <Trash2 size={15} />
                       쪽지 삭제
                      </button>
                  )}
                 </div>
                </div>
            )}
           </div>
       ) : (
           <section className="landing">
            <div className="hero">
             <div className="hero-copy">
              <h1>
               너에게만
               <br />
               전하고 싶은 <em>마음.</em>
              </h1>

              <p className="hero-desc">
               친구들에게 나만의 방명록을 공유해 보세요.
               <br />
               남겨진 쪽지는 오직 나만 읽을 수 있어요.
              </p>
             </div>

             <Mascot />

             <div className="hero-foot">
                                <span>
                                    <Link2 size={16} />
                                    나만의 고유 링크
                                </span>

              <span>
                                    <Mail size={16} />
                                    가입 없이 쪽지 남기기
                                </span>

              <span>
                                    <LockKeyhole size={15} />
                                    비밀 편지함
                                </span>
             </div>
            </div>

            <div className="card auth-card">
             <div className="auth-head">
                                <span className="auth-icon">
                                    <Heart
                                        size={22}
                                        fill="currentColor"
                                        strokeWidth={0}
                                    />
                                </span>

              <h2>
               {mode === "signup"
                   ? "나만의 방명록 만들기"
                   : "다시 만나서 반가워요"}
              </h2>

              <p>
               {mode === "signup"
                   ? "간단한 가입으로 나만의 공간을 만들어 보세요."
                   : "로그인하고 도착한 쪽지를 확인해 보세요."}
              </p>
             </div>

             <div role="tablist" className="tabs">
              <button
                  role="tab"
                  aria-selected={mode === "signup"}
                  onClick={() => {
                   setMode("signup");
                   setError("");
                  }}
              >
               회원가입
              </button>

              <button
                  role="tab"
                  aria-selected={mode === "login"}
                  onClick={() => {
                   setMode("login");
                   setError("");
                  }}
              >
               로그인
              </button>
             </div>

             <form onSubmit={submitAuth}>
              <label className="field">
               아이디
               <input
                   required
                   minLength={4}
                   maxLength={24}
                   pattern="[A-Za-z0-9_]{4,24}"
                   autoComplete="username"
                   placeholder={
                    mode === "signup"
                        ? "영문, 숫자, 밑줄 4~24자"
                        : "아이디를 입력해 주세요"
                   }
                   value={username}
                   onChange={e => setUsername(e.target.value)}
               />
              </label>

              <Password
                  value={password}
                  setValue={setPassword}
                  signup={mode === "signup"}
              />

              {mode === "signup" && (
                  <label className="field">
                   닉네임
                   <input
                       required
                       maxLength={20}
                       value={nickname}
                       onChange={e => setNickname(e.target.value)}
                       placeholder="친구에게 보여 줄 이름"
                   />
                  </label>
              )}

              {error && (
                  <p className="error" role="alert">
                   {error}
                  </p>
              )}

              <button
                  className="primary"
                  disabled={busy}
              >
               {busy
                   ? "잠시만 기다려 주세요…"
                   : mode === "signup"
                       ? "내 방명록 만들기"
                       : "내 방명록 열기"}

               <Heart size={17} />
              </button>
             </form>

             <Privacy />
            </div>
           </section>
       )}
      </main>

      <footer>
       소곤소곤 <span>·</span> 마음은 조용히, 진심은 오래.
      </footer>
     </div>
 );
}