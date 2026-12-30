import { groups, type Group } from "./services/storage";

export function Anatomy({ group }: { group: Group }) {
  const i = groups.indexOf(group);
  return (
    <span className="anatomy" role="img" aria-label={group} data-group={i}>
      {i === 0 ? (
        <img src="/fullbody.webp" alt="" />
      ) : (
        <span
          className="muscleSprite"
          style={{
            backgroundPosition: (i % 3) * 50 + "% " + (i < 3 ? 0 : 100) + "%",
          }}
        />
      )}
    </span>
  );
}
