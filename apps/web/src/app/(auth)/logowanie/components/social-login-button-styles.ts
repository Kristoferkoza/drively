// Layout, typography, outline and the after/hover/focus scaffolding shared by
// the Google and Facebook login buttons. Each provider supplies only its own
// colour deltas (bg/text/border, after:bg-*, hover shadow).
export const socialLoginButtonBaseStyles = `
    relative flex justify-center items-center box-border rounded-md h-10 max-sm:h-11 w-fit mx-auto px-3 py-0 gap-2.5
    font-roboto text-sm font-medium leading-5 tracking-[0.25px]
    outline-none
    after:absolute after:size-full after:opacity-0 after:transition-opacity after:duration-[0.218s]
    transition-shadow duration-[0.218s]
    hover:after:opacity-[8%]
    focus-visible:focus-ring
    focus:after:opacity-[12%] active:after:opacity-[12%]
`;
