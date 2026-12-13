import { Share } from "react-native";
import * as Clipboard from "expo-clipboard";

export const writeClipboard = Clipboard.setStringAsync;
export const canShareText = true;

export function shareMemoText(text) {
  return Share.share({ message: text });
}
