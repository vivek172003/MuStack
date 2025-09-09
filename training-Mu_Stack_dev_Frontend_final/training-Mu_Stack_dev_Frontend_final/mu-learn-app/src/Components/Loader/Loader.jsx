import React from "react";
import { DotLoader } from "react-spinners";

const Loader = () => {
  return (
    <div className="relative w-full h-screen flex justify-center items-center">
      <DotLoader color="#8e00a3" data-testid="mock-dot-loader" />
    </div>
  );
};

export default Loader;