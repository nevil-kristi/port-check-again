import { Github } from "lucide-react";

const GithubBtn = () => {
  return (
    <a
      href="https://github.com/taqui-786"
      target="_blank"
      rel="noopener noreferrer"
      className="animate-pulse absolute left-0 bottom-16 sm:bottom-5 flex rounded-r-full justify-center items-center gap-2 z-50 w-fit h-fit p-2 shadow-md border-y border-r border-black hover:bg-primary hover:text-white hover:animate-none"
    >
      <Github />
      <span className="font-rubik text-2xl max-sm:text-xl">Github</span>
    </a>
  );
};

export default GithubBtn;
