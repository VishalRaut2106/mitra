import { createAvatar } from "@bible-strong/avatar-react";
import oneeCharacter from "../onee.avatar.json";

// Validates onee.avatar.json once at module init per @bible-strong/avatar-react guide.
export const Onee = createAvatar(oneeCharacter);
