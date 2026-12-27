const colors = [
  "#ffdfaa",
  "#f6d1d0",
  "#ffdf97",
  "#fac6ce",
  "#ddebb7",
  "#ffe3a9",
  "#f6d1ac",
  "#d3e8db",
  "#ffd4b4",
  "#f5ddb0",
  "#f8cdac",
  "#d3e8bc",
];
export function Plate({ id }: { id: number }) {
  if (id >= 12) id = [0, 5, 3, 11, 11, 10, 11, 4, 5, 1, 11, 10][id - 12];
  const stack = id === 0 || id === 2 || id === 4 || id === 5 || id === 9;
  const fruit = [0, 1, 3].includes(id);
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 100 100"
      style={{ background: colors[id] }}
    >
      <ellipse cx="51" cy="62" rx="40" ry="29" fill="#603916" opacity=".14" />
      <ellipse cx="50" cy="55" rx="41" ry="31" fill="#fffcf6" />
      <ellipse
        cx="50"
        cy="54"
        rx="34"
        ry="24"
        fill={
          id === 10
            ? "#e87920"
            : id === 3
              ? "#ec8896"
              : id === 1
                ? "#ead4b1"
                : "#f4e9d6"
        }
      />
      {stack
        ? [0, 1, 2].map((i) => (
            <g
              key={i}
              transform={"translate(50 " + (58 - i * 8) + ") rotate(-9)"}
            >
              {id === 4 ? (
                <path
                  d="M-30 12L0 -19L31 13Z"
                  stroke={i === 1 ? "#629349" : "#b56b30"}
                  strokeWidth="6"
                  strokeLinejoin="round"
                  fill="#ffda98"
                />
              ) : (
                <>
                  <ellipse cy="4" rx="30" ry="18" fill="#a9531b" />
                  <ellipse
                    rx="30"
                    ry="18"
                    fill={id === 0 ? "#ed9b33" : "#ffcd53"}
                    stroke="#ffdf88"
                    strokeWidth="2"
                  />
                </>
              )}
            </g>
          ))
        : Array.from({ length: 29 }, (_, i) => (
            <ellipse
              key={i}
              rx={id === 8 ? 8 : 4.8}
              ry="3.6"
              cx={(50 + Math.sin(i * 2.4) * Math.sqrt(i) * 5.4).toFixed(2)}
              cy={(52 + Math.cos(i * 2.4) * Math.sqrt(i) * 3.8).toFixed(2)}
              fill={
                fruit
                  ? ["#fbe8c2", "#ae6434", "#fff6e8"][i % 3]
                  : ["#548538", "#ffc558", "#f07528", "#d84324", "#89b748"][
                      i % 5
                    ]
              }
            />
          ))}
      {fruit ? (
        <g>
          {[0, 1, 2].map((i) => (
            <g
              key={i}
              transform={
                "translate(" + (34 + i * 10) + " " + (37 + i * 5) + ")"
              }
            >
              <circle r="9" fill="#fff1b9" stroke="#e5af48" />
              <circle r="2" fill="#deb06b" />
            </g>
          ))}
          <path d="M48 26Q59 16 69 30L62 46Q57 47 48 26" fill="#da3940" />
          <path
            d="M58 29Q44 26 48 17Q60 17 58 29Q64 14 73 21Q70 29 58 29"
            fill="#46833b"
          />
          <g fill="#40375c">
            <circle cx="68" cy="45" r="5" />
            <circle cx="36" cy="49" r="5" />
          </g>
        </g>
      ) : (
        <g transform={stack ? "translate(2 -12)" : ""}>
          {!stack &&
            id !== 10 &&
            [0, 1, 2].map((i) => (
              <g
                key={i}
                transform={
                  "translate(" +
                  (34 + i * 10) +
                  " " +
                  (45 + i * 4) +
                  ") rotate(28)"
                }
              >
                <rect
                  width="11"
                  height="33"
                  rx="5"
                  y="-17"
                  fill={id === 7 ? "#fff6cc" : "#ffc279"}
                  stroke="#b76530"
                  strokeWidth="1.5"
                />
                <path
                  d="M2 -10h7M1 -3h8M2 4h7"
                  stroke="#b96730"
                  strokeWidth="2.5"
                />
              </g>
            ))}
          <path
            d="M54 37Q36 38 38 24Q52 22 54 37Q59 18 74 24Q72 39 54 37"
            fill="#387337"
          />
          <circle cx="63" cy="41" r="7" fill="#da402a" />
          <circle cx="65" cy="39" r="2" fill="#ff9d69" />
        </g>
      )}
    </svg>
  );
}
