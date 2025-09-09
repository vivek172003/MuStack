import React, { useState, useEffect } from "react";
import { motion } from "framer-motion"; // Import motion
import "animate.css";
import { FaAnglesDown, headerImg } from "../../assets/AssetsImport";
import TrackVisibility from "react-on-screen";
const Hero = () => {
  const [loopNum, setLoopNum] = useState(0);
  const [isDeleting, setIsDeleting] = useState(false);
  const [text, setText] = useState("");
  const [delta, setDelta] = useState(
    300 - (crypto.getRandomValues(new Uint32Array(1))[0] % 100)
  );
  const toRotate = ["Mu-Courses", "Mu-Excellence", "Mu-Engineering"];
  const period = 2000;

  useEffect(() => {
    let ticker = setInterval(() => {
      tick();
    }, delta);

    return () => clearInterval(ticker);
  }, [text]);

  const tick = () => {
    let i = loopNum % toRotate.length;
    let fullText = toRotate[i];
    let updatedText = isDeleting
      ? fullText.substring(0, text.length - 1)
      : fullText.substring(0, text.length + 1);

    setText(updatedText);

    if (isDeleting) {
      setDelta((prevDelta) => prevDelta / 2);
    }

    if (!isDeleting && updatedText === fullText) {
      setIsDeleting(true);
      setDelta(period);
    } else if (isDeleting && updatedText === "") {
      setIsDeleting(false);
      setLoopNum(loopNum + 1);
      setDelta(500);
    }
  };

  return (
    <div>
      <section
        id="home"
        className="relative flex items-center justify-center min-h-screen bg-cover bg-center"
      >
        <div className="container mx-auto px-4 flex flex-col md:flex-row items-center">
          <div className="w-full md:w-1/2 text-center md:text-left">
            <TrackVisibility>
              {({ isVisible }) => (
                <motion.div
                  initial={{ opacity: 0, y: 50 }}
                  animate={{
                    opacity: isVisible ? 1 : 0,
                    y: isVisible ? 0 : 50,
                  }}
                  transition={{ duration: 0.8 }}
                >
                  <h1 className="text-4xl font-bold mt-24 text-amber-50">
                    Welcome to <span className="text-indigo-500">{text}</span>
                  </h1>
                  <p className="text-gray-400 mt-4 max-w-lg">
                    Your personalized e-learning platform to explore expert-led
                    courses, flashcards, quizzes, knowledge tests, notes, and
                    more—all in one place. Track your progress, stay motivated,
                    and master new skills at your own pace. Get Started Today!!
                  </p>
                </motion.div>
              )}
            </TrackVisibility>
          </div>

          {/* Animated Header Image */}
          <div className="w-full md:w-1/2 flex justify-center mt-20 md:mt-20">
            <motion.img
              src={headerImg}
              alt="Header Img"
              className="w-3/4 mx-auto"
              animate={{
                y: [0, -40, 0],
                // Move up and down
              }}
              transition={{
                duration: 5,
                repeat: Infinity,
                repeatType: "reverse",
              }}
            />
          </div>
        </div>
        <motion.div
          className="text-white absolute text-5xl bottom-7 cursor-pointer"
          animate={{
            y: [0, -15, 0],
            // Move up and down
          }}
          transition={{
            duration: 2,
            repeat: Infinity,
            repeatType: "reverse",
          }}
          onClick={() => {
            const target = document.getElementById("opted-course-card");
            if (target) {
              target.scrollIntoView({ behavior: "smooth" });
            }
          }}
        >
          <FaAnglesDown />
        </motion.div>
      </section>
    </div>
  );
};

export default Hero;
