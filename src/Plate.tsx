export function Plate({ id }: { id: number }) {
  return (
    <img
      className="plate-photo"
      loading="lazy"
      decoding="async"
      src={"/meals/" + id + ".webp"}
      alt=""
      width="440"
      height="440"
    />
  );
}
