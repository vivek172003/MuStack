import React, { useEffect, useState, useRef } from "react";
import { useDispatch, useSelector } from "react-redux";
import {
  fetchFlashcards,
  nextCard,
  prevCard,
  markCard,
  flipCard,
  toggleStar,
  initializeComponent,
  updateTopicCards,
  markFlashcardImportant,
  toggleProgressSummary,
} from "../../redux/flashcardsSlice";
import Loader from "../Loader/Loader";
import {
  X,
  Star,
  Check,
  AlertCircle,
  ChevronLeft,
  ChevronRight,
} from "../../assets/AssetsImport";

const FlashcardsComponent = () => {
  const dispatch = useDispatch();
  const {
    cards,
    currentIndex,
    cardProgress,
    isLoading,
    error,
    flipped,
    sessionCards,
    trackingEnabled,
    showProgressSummary,
    starred,
  } = useSelector((state) => state.flashcards);
  const { selectedCourse, selectedTopic } = useSelector(
    (state) => state.courses
  );
  const { user } = useSelector((state) => state.auth);
  const [isFlipping, setIsFlipping] = useState(false);
  const [springAnimation, setSpringAnimation] = useState(false);
  const cardRef = useRef(null);

  // Initialize component on mount
  useEffect(() => {
    const courseID = selectedCourse?.courseID;
    const topicID = selectedTopic?.topicID;
    const sessionID = user?.sessionID;

    if (courseID && sessionID && topicID) {
      dispatch(fetchFlashcards({ courseID, topicID, sessionID }));
      dispatch(initializeComponent());
    }
  }, [dispatch, selectedCourse, selectedTopic, user]);

  useEffect(() => {
    dispatch(updateTopicCards());
  }, [cards, dispatch]);

  // Handle keyboard shortcuts
  useEffect(() => {
    const handleKeyDown = (event) => {
      if (event.key === "ArrowRight") {
        handleNext();
      } else if (event.key === "ArrowLeft") {
        handlePrev();
      } else if (event.key === "Enter") {
        handleFlip();
      } else if (event.key === "Escape") {
        dispatch(toggleProgressSummary());
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [dispatch]);

  // Helper to animate star when clicked
  const animateStar = (element) => {
    element.classList.add("scale-125");
    setTimeout(() => {
      element.classList.remove("scale-125");
    }, 200);
  };

  // Handle star click event
  const handleStarClick = (e) => {
    e.stopPropagation();
    if (showProgressSummary) return;

    animateStar(e.currentTarget);
    dispatch(toggleStar());

    const card = sessionCards[currentIndex];
    const sessionID = user?.sessionID;
    if (sessionID) {
      dispatch(
        markFlashcardImportant({
          questionID: parseInt(card.id),
          flashcardStatus: !starred[card.id],
          sessionID,
        })
      );
    }
  };

  // Handle animation phase changes with separate functions instead of nested timeouts
  const startFlip = () => {
    setIsFlipping(true);
    setSpringAnimation(true);
    setTimeout(midFlip, 300);
  };

  const midFlip = () => {
    dispatch(flipCard());
    setTimeout(endFlip, 300);
  };

  const endFlip = () => {
    setIsFlipping(false);
    setTimeout(() => setSpringAnimation(false), 300);
  };

  // Main flip handler
  const handleFlip = () => {
    if (isFlipping) return;
    startFlip();
  };

  // Handle keyboard events for cards
  const handleCardKeyDown = (event) => {
    if (event.key === "Enter" || event.key === " ") {
      handleFlip();
      event.preventDefault();
    }
  };

  // Extracted card transition animation logic
  const animateCardTransition = (direction, callback) => {
    if (!cardRef.current) {
      callback();
      return;
    }

    const transitionClass =
      direction === "next" ? "translate-x-4" : "-translate-x-4";
    cardRef.current.classList.add(transitionClass, "opacity-0");

    setTimeout(() => {
      callback();
      requestAnimationFrame(() => {
        if (cardRef.current) {
          cardRef.current.classList.remove(transitionClass, "opacity-0");
        }
      });
    }, 150);
  };

  const handleNext = () => {
    if (isFlipping) return;
    animateCardTransition("next", () => dispatch(nextCard()));
  };

  const handlePrev = () => {
    if (isFlipping) return;
    animateCardTransition("prev", () => dispatch(prevCard()));
  };

  // Early return for loading state
  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-64">
        <Loader className="w-12 h-12 text-purple-500 animate-spin" />
      </div>
    );
  }

  // Early return for error state
  if (error || sessionCards.length === 0) {
    return (
      <div className="text-gray-500 text-center text-xl p-8 rounded-2xl bg-white/5 backdrop-blur shadow-lg border border-gray-200/20">
        <AlertCircle className="w-12 h-12 mx-auto mb-3 text-gray-400" />
        No flashcards available for this topic.
      </div>
    );
  }

  const currentCard = sessionCards[currentIndex];
  const progress = Math.round(((currentIndex + 1) / sessionCards.length) * 100);
  const cardTransitionStyle = {
    transform: flipped ? "rotateY(180deg)" : "rotateY(0deg)",
    transition: `transform ${isFlipping ? "0.6s" : "0.5s"} ${
      isFlipping
        ? "cubic-bezier(0.3, 1.2, 0.2, 1)"
        : "cubic-bezier(0.4, 0, 0.2, 1)"
    }`,
  };

  const renderFrontCard = () => (
    <div
       
      onClick={handleFlip}
      onKeyDown={handleCardKeyDown}
      className={`absolute inset-0 p-6 rounded-2xl shadow-2xl backface-hidden cursor-pointer 
        bg-gradient-to-br from-violet-400 via-purple-500 to-indigo-500 flex flex-col items-center justify-center
        border border-white/30 ${flipped ? "opacity-0" : "opacity-100"}`}
      style={{
        backfaceVisibility: "hidden",
        boxShadow:
          "0 20px 25px -5px rgba(0, 0, 0, 0.2), 0 10px 10px -5px rgba(0, 0, 0, 0.1), 0 0 0 1px rgba(255, 255, 255, 0.1) inset",
      }}
      aria-label="Flashcard question"
    >
      <div className="absolute top-0 left-0 w-full h-full overflow-hidden rounded-2xl">
        {/* Card texture */}
        <div className="absolute inset-0 opacity-10 bg-[radial-gradient(circle_at_50%_120%,_rgba(255,255,255,0.3),rgba(0,0,0,0))]" />
        <div className="absolute inset-0 bg-gradient-to-br from-white/5 to-transparent" />
        <div className="absolute top-0 right-0 w-40 h-40 bg-white/10 rounded-full -translate-y-20 translate-x-20 blur-xl" />
        <div className="absolute bottom-0 left-0 w-40 h-40 bg-indigo-400/20 rounded-full translate-y-20 -translate-x-20 blur-xl" />
      </div>

      <div className="text-2xl font-medium text-white text-center max-w-lg">
        {currentCard.question}
      </div>

      <div className="absolute bottom-4 text-white/70 text-sm flex items-center gap-1 bg-white/10 px-3 py-1 rounded-full backdrop-blur-sm">
        <span className="animate-pulse mr-1 w-2 h-2 rounded-full bg-white inline-block"></span>
        {" Tap to reveal answer"}
      </div>
    </div>
  );

  const renderBackCard = () => (
    <div
      onClick={handleFlip}
      onKeyDown={handleCardKeyDown}
      className={`absolute inset-0 p-6 rounded-2xl shadow-2xl backface-hidden cursor-pointer 
        bg-gradient-to-br from-indigo-500 via-purple-600 to-violet-500 flex flex-col items-center justify-center
        border border-white/30 ${flipped ? "opacity-100" : "opacity-0"}`}
      style={{
        backfaceVisibility: "hidden",
        transform: "rotateY(180deg)",
        boxShadow:
          "0 20px 25px -5px rgba(0, 0, 0, 0.2), 0 10px 10px -5px rgba(0, 0, 0, 0.1), 0 0 0 1px rgba(255, 255, 255, 0.1) inset",
      }}
      aria-label="Flashcard answer"
    >
      <div className="absolute top-0 left-0 w-full h-full overflow-hidden rounded-2xl">
        {/* Card texture */}
        <div className="absolute inset-0 opacity-10 bg-[radial-gradient(circle_at_50%_-20%,_rgba(255,255,255,0.3),rgba(0,0,0,0))]" />
        <div className="absolute inset-0 bg-gradient-to-tl from-white/5 to-transparent" />
        <div className="absolute top-0 left-0 w-40 h-40 bg-white/10 rounded-full -translate-y-20 -translate-x-20 blur-xl" />
        <div className="absolute bottom-0 right-0 w-40 h-40 bg-indigo-400/20 rounded-full translate-y-20 translate-x-20 blur-xl" />
      </div>

      <div className="text-2xl font-medium text-white text-center max-w-lg">
        {currentCard.answer}
      </div>

      <div className="absolute bottom-4 text-white/70 text-sm flex items-center gap-1 bg-white/10 px-3 py-1 rounded-full backdrop-blur-sm">
        <span className="animate-pulse mr-1 w-2 h-2 rounded-full bg-white inline-block"></span>
        {" Tap to see question"}
      </div>
    </div>
  );

  const renderProgressBadge = () => {
    if (!trackingEnabled) return null;

    const progressStatus = cardProgress[currentCard?.id];
    if (progressStatus === "known") {
      return (
        <span className="text-xs font-medium bg-green-100 text-green-800 px-3 py-1.5 rounded-full flex items-center shadow-lg">
          <Check className="w-3 h-3 mr-1" /> Known
        </span>
      );
    } else if (progressStatus === "yetToLearn") {
      return (
        <span className="text-xs font-medium bg-red-100 text-red-800 px-3 py-1.5 rounded-full flex items-center shadow-lg">
          <AlertCircle className="w-3 h-3 mr-1" /> Yet to Learn
        </span>
      );
    }
    return null;
  };

  return (
    <div className="flex flex-col items-center mt-8 bg-gradient-to-br from-indigo-600 via-purple-600 to-pink-500 p-6 rounded-3xl shadow-2xl justify-center relative overflow-hidden">
      {/* Decorative elements */}
      <div className="absolute inset-0 overflow-hidden opacity-20">
        <div className="absolute -top-20 -left-20 w-64 h-56 rounded-full bg-white/20" />
        <div className="absolute -bottom-32 -right-32 w-96 h-56 rounded-full bg-pink-300/30" />
        <div className="absolute top-1/2 left-1/4 w-32 h-32 rounded-full bg-indigo-300/30" />
      </div>

      <div className="relative z-10 mb-4 w-full">
        <div className="flex items-center justify-between mb-2">
          <div className="text-white font-medium">
            <span className="bg-white/20 backdrop-blur-sm px-4 py-1.5 rounded-full">
              Card {currentIndex + 1} of {sessionCards.length}
            </span>
          </div>

          <div className="text-white text-sm font-medium">
            <span className="bg-white/20 backdrop-blur-sm px-4 py-1.5 rounded-full flex items-center">
              {selectedTopic?.name || "Flashcards"}
            </span>
          </div>
        </div>

        {/* Progress bar */}
        <div className="w-full bg-white/20 h-1.5 rounded-full overflow-hidden">
          <div
            className="h-full bg-gradient-to-r from-green-400 to-emerald-500 transition-all duration-300"
            style={{ width: `${progress}%` }}
          />
        </div>
      </div>

      <div className="relative flex items-center justify-center w-full max-w-4xl">
        <button
          onClick={handlePrev}
          disabled={isFlipping}
          className="absolute -left-4 text-white bg-white/30 hover:bg-white/40 backdrop-blur-md rounded-full p-3 transition-all duration-300 shadow-lg z-20 group disabled:opacity-50 disabled:cursor-not-allowed"
          aria-label="Previous card"
        >
          <ChevronLeft className="w-6 h-6 group-hover:-translate-x-0.5 transition-transform" />
        </button>

        <div
          className="relative w-full max-w-2xl h-72 perspective-1000"
          ref={cardRef}
        >
          <div
            className={`absolute inset-0 preserve-3d transition-all ${
              isFlipping ? "duration-600" : "duration-300"
            } ${springAnimation ? "animate-card-flip" : ""}`}
            style={cardTransitionStyle}
          >
            {renderFrontCard()}
            {renderBackCard()}
          </div>
        </div>

        <button
          onClick={handleNext}
          disabled={isFlipping}
          className="absolute -right-4 text-white bg-white/30 hover:bg-white/40 backdrop-blur-md rounded-full p-3 transition-all duration-300 shadow-lg z-20 group disabled:opacity-50 disabled:cursor-not-allowed"
          aria-label="Next card"
        >
          <ChevronRight className="w-6 h-6 group-hover:translate-x-0.5 transition-transform" />
        </button>

        <button
          onClick={handleStarClick}
          className="absolute top-4 right-4 z-20 text-yellow-300 hover:scale-110 transition-all duration-300 p-2 bg-white/10 backdrop-blur-sm rounded-full"
          aria-label={starred[currentCard?.id] ? "Unstar card" : "Star card"}
        >
          <Star
            className={`w-6 h-6 transition-all duration-300 ${
              starred[currentCard?.id] ? "fill-yellow-300 drop-shadow-lg" : ""
            }`}
          />
        </button>

        {trackingEnabled && (
          <div className="absolute bottom-4 right-4 z-20 flex items-center">
            {renderProgressBadge()}
          </div>
        )}
      </div>

      {trackingEnabled && !showProgressSummary && (
        <div className="flex justify-center mt-6 space-x-4">
          <button
            onClick={() => dispatch(markCard("yetToLearn"))}
            className={`px-6 py-2.5 rounded-full text-sm font-medium flex items-center transition-all duration-300 shadow-lg ${
              cardProgress[currentCard?.id] === "yetToLearn"
                ? "bg-red-500 text-white"
                : "bg-white/20 backdrop-blur-sm text-white hover:bg-white/30"
            }`}
            aria-label="Mark as yet to learn"
          >
            <X className="w-4 h-4 mr-2" /> Yet to Learn
          </button>
          <button
            onClick={() => dispatch(markCard("known"))}
            className={`px-6 py-2.5 rounded-full text-sm font-medium flex items-center transition-all duration-300 shadow-lg ${
              cardProgress[currentCard?.id] === "known"
                ? "bg-green-500 text-white"
                : "bg-white/20 backdrop-blur-sm text-white hover:bg-white/30"
            }`}
            aria-label="Mark as known"
          >
            <Check className="w-4 h-4 mr-2" /> Known
          </button>
        </div>
      )}

      {/* Add some keyframe animations to the stylesheet */}
      <style>{`
        @keyframes card-flip {
          0%, 100% { transform: ${
            flipped ? "rotateY(180deg)" : "rotateY(0deg)"
          }; }
          40% { transform: ${flipped ? "rotateY(160deg)" : "rotateY(20deg)"}; }
          60% { transform: ${flipped ? "rotateY(200deg)" : "rotateY(-20deg)"}; }
          80% { transform: ${flipped ? "rotateY(175deg)" : "rotateY(5deg)"}; }
        }
        
        .animate-card-flip {
          animation: card-flip 0.8s ease-out;
        }
        
        .perspective-1000 {
          perspective: 2000px;
        }
        
        .preserve-3d {
          transform-style: preserve-3d;
        }
        
        .backface-hidden {
          backface-visibility: hidden;
        }
      `}</style>
    </div>
  );
};

export default FlashcardsComponent;
