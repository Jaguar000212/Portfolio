export default function SegmentedSelector({options, value, onChange, label, controls, className = ""}) {
    return (
        <div
            className={`inline-flex p-1 rounded-lg bg-gray-100 dark:bg-gray-800 max-w-full flex-wrap ${className}`}
            role="group"
            aria-label={label}
        >
            {options.map(({id, label: optionLabel}) => (
                <button
                    key={id}
                    type="button"
                    aria-pressed={value === id}
                    aria-controls={controls}
                    onClick={() => onChange(id)}
                    className={`font-heading px-4 py-2 rounded-md text-sm font-medium transition-colors duration-300 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary ${value === id
                        ? "bg-white dark:bg-gray-900 text-primary shadow-sm"
                        : "text-gray-600 dark:text-gray-400 hover:text-secondary dark:hover:text-secondary"
                    }`}
                >
                    {optionLabel}
                </button>
            ))}
        </div>
    );
}
