// 3D icons. Chat and Notes are Mahmoud's own artwork, recolored to
// the app's green/amber; the others were drawn
// for this app in the same glossy style (source: scripts/icons3d).
// Each is resized to small WebP files so it stays light on phones, and is a
// component with the same shape as a lucide icon, so it can be passed
// anywhere an `icon` prop is accepted.
// size: "nav" (24px, menus and tab bars) or "tile" (48px, stat tiles).
import chat24 from "../assets/icons3d/chat-24.webp";
import chat48 from "../assets/icons3d/chat-48.webp";
import chat72 from "../assets/icons3d/chat-72.webp";
import chat96 from "../assets/icons3d/chat-96.webp";
import notes24 from "../assets/icons3d/notes-24.webp";
import notes48 from "../assets/icons3d/notes-48.webp";
import notes72 from "../assets/icons3d/notes-72.webp";
import notes96 from "../assets/icons3d/notes-96.webp";
import clients24 from "../assets/icons3d/clients-24.webp";
import clients48 from "../assets/icons3d/clients-48.webp";
import clients72 from "../assets/icons3d/clients-72.webp";
import clients96 from "../assets/icons3d/clients-96.webp";
import home24 from "../assets/icons3d/home-24.webp";
import home48 from "../assets/icons3d/home-48.webp";
import home72 from "../assets/icons3d/home-72.webp";
import home96 from "../assets/icons3d/home-96.webp";
import users24 from "../assets/icons3d/users-24.webp";
import users48 from "../assets/icons3d/users-48.webp";
import users72 from "../assets/icons3d/users-72.webp";
import users96 from "../assets/icons3d/users-96.webp";
import user24 from "../assets/icons3d/user-24.webp";
import user48 from "../assets/icons3d/user-48.webp";
import user72 from "../assets/icons3d/user-72.webp";
import user96 from "../assets/icons3d/user-96.webp";
import clipboard24 from "../assets/icons3d/clipboard-24.webp";
import clipboard48 from "../assets/icons3d/clipboard-48.webp";
import clipboard72 from "../assets/icons3d/clipboard-72.webp";
import clipboard96 from "../assets/icons3d/clipboard-96.webp";
import gear24 from "../assets/icons3d/gear-24.webp";
import gear48 from "../assets/icons3d/gear-48.webp";
import gear72 from "../assets/icons3d/gear-72.webp";
import gear96 from "../assets/icons3d/gear-96.webp";
import bell24 from "../assets/icons3d/bell-24.webp";
import bell48 from "../assets/icons3d/bell-48.webp";
import bell72 from "../assets/icons3d/bell-72.webp";
import bell96 from "../assets/icons3d/bell-96.webp";
import shield24 from "../assets/icons3d/shield-24.webp";
import shield48 from "../assets/icons3d/shield-48.webp";
import shield72 from "../assets/icons3d/shield-72.webp";
import shield96 from "../assets/icons3d/shield-96.webp";
import card24 from "../assets/icons3d/card-24.webp";
import card48 from "../assets/icons3d/card-48.webp";
import card72 from "../assets/icons3d/card-72.webp";
import card96 from "../assets/icons3d/card-96.webp";
import sliders24 from "../assets/icons3d/sliders-24.webp";
import sliders48 from "../assets/icons3d/sliders-48.webp";
import sliders72 from "../assets/icons3d/sliders-72.webp";
import sliders96 from "../assets/icons3d/sliders-96.webp";
import meal24 from "../assets/icons3d/meal-24.webp";
import meal48 from "../assets/icons3d/meal-48.webp";
import meal72 from "../assets/icons3d/meal-72.webp";
import meal96 from "../assets/icons3d/meal-96.webp";
import clock24 from "../assets/icons3d/clock-24.webp";
import clock48 from "../assets/icons3d/clock-48.webp";
import clock72 from "../assets/icons3d/clock-72.webp";
import clock96 from "../assets/icons3d/clock-96.webp";

function make3dIcon(set) {
  return function Icon3d({ size = "nav" }) {
    const srcSet = size === "tile" ? `${set[48]} 1x, ${set[96]} 2x` : `${set[24]} 1x, ${set[48]} 2x, ${set[72]} 3x`;
    return <img className={`ct-icon-3d ct-icon-3d--${size}`} src={size === "tile" ? set[48] : set[24]} srcSet={srcSet} alt="" aria-hidden="true" draggable="false" />;
  };
}

// Decorative: the label next to it (or the button's aria-label) names it.
export const Chat3dIcon = make3dIcon({ 24: chat24, 48: chat48, 72: chat72, 96: chat96 });
export const Notes3dIcon = make3dIcon({ 24: notes24, 48: notes48, 72: notes72, 96: notes96 });
export const Home3dIcon = make3dIcon({ 24: home24, 48: home48, 72: home72, 96: home96 });
export const Clients3dIcon = make3dIcon({ 24: clients24, 48: clients48, 72: clients72, 96: clients96 });
export const Users3dIcon = make3dIcon({ 24: users24, 48: users48, 72: users72, 96: users96 });
export const User3dIcon = make3dIcon({ 24: user24, 48: user48, 72: user72, 96: user96 });
export const Clipboard3dIcon = make3dIcon({ 24: clipboard24, 48: clipboard48, 72: clipboard72, 96: clipboard96 });
export const Settings3dIcon = make3dIcon({ 24: gear24, 48: gear48, 72: gear72, 96: gear96 });
export const Bell3dIcon = make3dIcon({ 24: bell24, 48: bell48, 72: bell72, 96: bell96 });
export const Shield3dIcon = make3dIcon({ 24: shield24, 48: shield48, 72: shield72, 96: shield96 });
export const ProfileCard3dIcon = make3dIcon({ 24: card24, 48: card48, 72: card72, 96: card96 });
export const Sliders3dIcon = make3dIcon({ 24: sliders24, 48: sliders48, 72: sliders72, 96: sliders96 });
export const Meal3dIcon = make3dIcon({ 24: meal24, 48: meal48, 72: meal72, 96: meal96 });
export const History3dIcon = make3dIcon({ 24: clock24, 48: clock48, 72: clock72, 96: clock96 });
export const Chat3dTileIcon = (props) => <Chat3dIcon {...props} size="tile" />;
export const Users3dTileIcon = (props) => <Users3dIcon {...props} size="tile" />;
export const Clients3dTileIcon = (props) => <Clients3dIcon {...props} size="tile" />;
export const Bell3dTileIcon = (props) => <Bell3dIcon {...props} size="tile" />;
export const Notes3dTileIcon = (props) => <Notes3dIcon {...props} size="tile" />;
