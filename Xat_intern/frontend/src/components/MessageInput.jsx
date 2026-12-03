import { useEffect, useRef, useState } from "react";

export default function MessageInput({ disabled, onSend, onTyping, onStopTyping }) {
  const [text, setText] = useState("");
  const [image, setImage] = useState(null);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState("");
  const inputRef = useRef(null);
  const imageInputRef = useRef(null);
  const typingTimer = useRef(null);
  const stopTypingRef = useRef(onStopTyping);
  stopTypingRef.current = onStopTyping;

  useEffect(() => () => {
    window.clearTimeout(typingTimer.current);
    stopTypingRef.current();
  }, []);

  async function submit(event) {
    event.preventDefault();
    const content = text.trim();
    if ((!content && !image) || sending || disabled) return;
    setSending(true);
    setError("");
    try {
      await onSend({ content, image });
      setText("");
      setImage(null);
      inputRef.current?.focus();
    } catch (sendError) {
      setError(sendError.message);
    } finally {
      setSending(false);
      onStopTyping();
    }
  }

  function selectImage(event) {
    const selectedImage = event.target.files?.[0];
    event.target.value = "";
    if (!selectedImage) return;
    if (!["image/jpeg", "image/png", "image/gif", "image/webp"].includes(selectedImage.type)) {
      setError("Usa una imagen PNG, JPEG, GIF o WebP.");
      return;
    }
    if (selectedImage.size > 5 * 1024 * 1024) {
      setError("La imagen no puede superar los 5 MB.");
      return;
    }
    setImage(selectedImage);
    setError("");
  }

  function updateText(value) {
    setText(value);
    setError("");
    if (value.trim()) {
      onTyping();
      window.clearTimeout(typingTimer.current);
      typingTimer.current = window.setTimeout(onStopTyping, 900);
    } else {
      onStopTyping();
    }
  }

  return (
    <div className="composer-wrap">
      {error && <p className="composer-error" role="alert">{error}</p>}
      {image && (
        <div className="attachment-preview">
          <span>{image.name}</span>
          <button type="button" onClick={() => setImage(null)} disabled={sending}>Quitar imagen</button>
        </div>
      )}
      <form className="composer" onSubmit={submit}>
        <input
          ref={imageInputRef}
          className="attachment-input"
          type="file"
          accept="image/jpeg,image/png,image/gif,image/webp"
          onChange={selectImage}
          disabled={disabled || sending}
          aria-label="Seleccionar imagen"
        />
        <button
          className="attachment-button"
          type="button"
          onClick={() => imageInputRef.current?.click()}
          disabled={disabled || sending}
          aria-label="Adjuntar imagen"
          title="Adjuntar imagen"
        >
          +
        </button>
        <input
          ref={inputRef}
          aria-label="Escribe un mensaje"
          autoComplete="off"
          maxLength="2000"
          placeholder="Escribe un mensaje..."
          value={text}
          onChange={(event) => updateText(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === "Enter" && !event.shiftKey) {
              event.preventDefault();
              event.currentTarget.form.requestSubmit();
            }
          }}
          disabled={disabled || sending}
        />
        <span className="character-count">{text.length}/2000</span>
        <button className="send-button" type="submit" disabled={disabled || sending || (!text.trim() && !image)} aria-label="Enviar mensaje">
          <span aria-hidden="true">➤</span>
        </button>
      </form>
    </div>
  );
}
