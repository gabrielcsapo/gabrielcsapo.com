import Menu from "@components/Menu";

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

function Choices({ legend, name, options, children }) {
  return (
    <fieldset className={`reading-${name}`}>
      <legend className="visually-hidden">{legend}</legend>
      {options.map(([option, label]) => (
        <label key={option} data-option={option} title={label}>
          <input type="radio" className="visually-hidden" name={name} value={option} />
          {children(label)}
        </label>
      ))}
    </fieldset>
  );
}

// The "Aa" button that floats beside a post: its typeface, its size and its paper.
export default function ReadingTools() {
  return (
    <div className="reading-tools">
      <Menu label="Reading options" icon={<span className="reading-aa">Aa</span>} side="beside">
        <Choices legend="Typeface" name="font" options={fonts}>
          {(label) => <span>{label}</span>}
        </Choices>
        <div className="reading-size">
          <button type="button" aria-label="Smaller text" data-step="-1">
            A
          </button>
          <button type="button" aria-label="Larger text" data-step="1">
            A
          </button>
        </div>
        <Choices legend="Paper" name="paper" options={papers}>
          {(label) => <span className="visually-hidden">{label}</span>}
        </Choices>
      </Menu>
    </div>
  );
}
