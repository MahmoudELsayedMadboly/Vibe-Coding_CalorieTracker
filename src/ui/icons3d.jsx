// 3D icons supplied by Mahmoud (PNG/WebP), resized to small WebP files so
// they stay light on phones. Each icon is a component with the same shape as
// a lucide icon, so it can be passed anywhere an `icon` prop is accepted.
// size: "nav" (24px, menus and tab bars) or "tile" (48px, stat tiles).
import chat24 from "../assets/icons3d/chat-24.webp";
import chat48 from "../assets/icons3d/chat-48.webp";
import chat72 from "../assets/icons3d/chat-72.webp";
import chat96 from "../assets/icons3d/chat-96.webp";

function make3dIcon(set) {
  return function Icon3d({ size = "nav" }) {
    const srcSet = size === "tile" ? `${set[48]} 1x, ${set[96]} 2x` : `${set[24]} 1x, ${set[48]} 2x, ${set[72]} 3x`;
    return <img className={`ct-icon-3d ct-icon-3d--${size}`} src={size === "tile" ? set[48] : set[24]} srcSet={srcSet} alt="" aria-hidden="true" draggable="false" />;
  };
}

// Decorative: the label next to it (or the button's aria-label) names it.
export const Chat3dIcon = make3dIcon({ 24: chat24, 48: chat48, 72: chat72, 96: chat96 });
export const Chat3dTileIcon = (props) => <Chat3dIcon {...props} size="tile" />;
