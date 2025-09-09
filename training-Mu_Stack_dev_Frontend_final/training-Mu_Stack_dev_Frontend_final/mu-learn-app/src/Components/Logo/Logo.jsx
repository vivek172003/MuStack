import React from "react";
import { PiCodesandboxLogo } from "react-icons/pi";

const Logo = () => {
  return (
    <div className="flex items-center space-x-2 relative">
      <div className="absolute text-3xl -right-11 text-purple-400 animate-[spin_10s_linear_infinite]">
        <PiCodesandboxLogo />
      </div>
      <span className="text-2xl font-bold text-white relative after:content-[''] after:absolute after:right-0 after:bottom-0 after:w-1/4 after:h-[2.5px] after:bg-purple-600 after:rounded-4xl">
        Mu-Stack
      </span>
    </div>
  );
};

export default Logo;
