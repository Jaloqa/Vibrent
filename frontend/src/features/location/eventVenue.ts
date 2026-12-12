import type { Venue } from "../../data/types";
import type { Schemas } from "../../shared/api/client";
import { categoryStyle } from "../categories/categories";
import { toXY } from "./coords";

export function eventVenue(event: Schemas["Event"], userCity: string): Venue {
  const { x, y } = toXY({ lat: event.latitude, lng: event.longitude });
  return {
    id: event.id,
    name: event.title,
    typeLabel: event.categoryName,
    types: [],
    address: event.address,
    city: userCity,
    x: Math.round(x),
    y: Math.round(y),
    lat: event.latitude,
    lng: event.longitude,
    photo: categoryStyle(event.categoryId).photo,
    description: event.description,
  };
}
