import type { Venue } from "../../data/types";
import type { Schemas } from "../../shared/api/client";
import { categoryStyle } from "../categories/categories";
import { toXY } from "./coords";

const DEMO_MAP_RADIUS_M = 3500;

export function eventVenue(event: Schemas["Event"], userCity: string): Venue {
  const { x, y } = toXY({ lat: event.latitude, lng: event.longitude });
  const onDemoMap = Math.hypot(x, y) <= DEMO_MAP_RADIUS_M;
  return {
    id: event.id,
    name: event.title,
    typeLabel: event.categoryName,
    types: [],
    address: event.address,
    city: onDemoMap ? userCity : "poza mapą",
    x: Math.round(x),
    y: Math.round(y),
    photo: categoryStyle(event.categoryId).photo,
    description: event.description,
  };
}
