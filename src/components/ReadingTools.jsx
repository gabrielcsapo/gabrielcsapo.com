import Menu from "@components/Menu";
import { useTheme } from "@components/ThemeProvider";
import { SIZES, useReading } from "@utils/useReading";

const fonts = [
  ["serif", "Serif"],
  ["sans", "Sans"],
  ["mono", "Mono"],
];
const papers = [
  ["white", "White"],
  ["sand", "Sand"],
  ["sage", "Sage"],
  ["sky", "Sky"],
  ["black", "Black"],
];

function Choices({ legend, name, options, value, onChange, children }) {
  return (
    <fieldset className={`reading-${name}`}>
      <legend className="visually-hidden">{legend}</legend>
      {options.map(([option, label]) => (
        <label key={option} data-option={option} title={label}>
          <input
            type="radio"
            className="visually-hidden"
            name={name}
            checked={value === option}
            onChange={() => onChange(option)}
          />
          {children(label)}
        </label>
      ))}
    </fieldset>
  );
}

// The "Aa" button that floats beside a post: its typeface, its size and its paper.
export default function ReadingTools() {
  const [{ font, size, paper }, change] = useReading();
  const { theme, setTheme } = useTheme();
  const step = SIZES.indexOf(size);

  // Black is the site's own dark theme; every other paper is a light one.
  const choosePaper = (next) => {
    setTheme(next === "black" ? "dark" : "light");
    if (next !== "black") change({ paper: next });
  };

  return (
    <div className="reading-tools">
      <Menu label="Reading options" icon={<span className="reading-aa">Aa</span>} side="beside">
        <Choices
          legend="Typeface"
          name="font"
          options={fonts}
          value={font}
          onChange={(next) => change({ font: next })}
        >
          {(label) => <span>{label}</span>}
        </Choices>
        <div className="reading-size">
          <button
            type="button"
            aria-label="Smaller text"
            disabled={step === 0}
            onClick={() => change({ size: SIZES[step - 1] })}
          >
            A
          </button>
          <button
            type="button"
            aria-label="Larger text"
            disabled={step === SIZES.length - 1}
            onClick={() => change({ size: SIZES[step + 1] })}
          >
            A
          </button>
        </div>
        <Choices
          legend="Paper"
          name="paper"
          options={papers}
          value={theme === "dark" ? "black" : paper}
          onChange={choosePaper}
        >
          {(label) => <span className="visually-hidden">{label}</span>}
        </Choices>
      </Menu>
    </div>
  );
}
