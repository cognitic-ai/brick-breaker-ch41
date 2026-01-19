import { useEffect, useRef, useState } from "react";
import { View, Text, Pressable, useWindowDimensions } from "react-native";

const PADDLE_WIDTH = 80;
const PADDLE_HEIGHT = 12;
const BALL_SIZE = 12;
const BRICK_ROWS = 6;
const BRICK_COLS = 8;
const BRICK_HEIGHT = 20;
const BRICK_GAP = 4;
const FPS = 60;
const BALL_SPEED = 4;

type Ball = {
  x: number;
  y: number;
  dx: number;
  dy: number;
};

type Brick = {
  x: number;
  y: number;
  width: number;
  height: number;
  visible: boolean;
  color: string;
};

const colors = ["#FF6B6B", "#4ECDC4", "#45B7D1", "#FFA07A", "#98D8C8", "#F7DC6F"];

export default function IndexRoute() {
  const { width, height } = useWindowDimensions();
  const [paddleX, setPaddleX] = useState(width / 2 - PADDLE_WIDTH / 2);
  const [ball, setBall] = useState<Ball>({
    x: width / 2,
    y: height - 150,
    dx: BALL_SPEED,
    dy: -BALL_SPEED,
  });
  const [bricks, setBricks] = useState<Brick[]>([]);
  const [score, setScore] = useState(0);
  const [gameOver, setGameOver] = useState(false);
  const [won, setWon] = useState(false);
  const [started, setStarted] = useState(false);
  const animationRef = useRef<number>();

  const brickWidth = (width - BRICK_GAP * (BRICK_COLS + 1)) / BRICK_COLS;

  useEffect(() => {
    initBricks();
  }, [width]);

  const initBricks = () => {
    const newBricks: Brick[] = [];
    for (let row = 0; row < BRICK_ROWS; row++) {
      for (let col = 0; col < BRICK_COLS; col++) {
        newBricks.push({
          x: BRICK_GAP + col * (brickWidth + BRICK_GAP),
          y: 80 + row * (BRICK_HEIGHT + BRICK_GAP),
          width: brickWidth,
          height: BRICK_HEIGHT,
          visible: true,
          color: colors[row % colors.length],
        });
      }
    }
    setBricks(newBricks);
  };

  const resetGame = () => {
    setPaddleX(width / 2 - PADDLE_WIDTH / 2);
    setBall({
      x: width / 2,
      y: height - 150,
      dx: BALL_SPEED,
      dy: -BALL_SPEED,
    });
    initBricks();
    setScore(0);
    setGameOver(false);
    setWon(false);
    setStarted(false);
  };

  useEffect(() => {
    if (!started || gameOver || won) return;

    const gameLoop = () => {
      setBall((prevBall) => {
        let newX = prevBall.x + prevBall.dx;
        let newY = prevBall.y + prevBall.dy;
        let newDx = prevBall.dx;
        let newDy = prevBall.dy;

        // Wall collisions
        if (newX <= BALL_SIZE / 2 || newX >= width - BALL_SIZE / 2) {
          newDx = -newDx;
          newX = newX <= BALL_SIZE / 2 ? BALL_SIZE / 2 : width - BALL_SIZE / 2;
        }
        if (newY <= BALL_SIZE / 2) {
          newDy = -newDy;
          newY = BALL_SIZE / 2;
        }

        // Paddle collision
        if (
          newY + BALL_SIZE / 2 >= height - 100 - PADDLE_HEIGHT &&
          newY + BALL_SIZE / 2 <= height - 100 &&
          newX >= paddleX &&
          newX <= paddleX + PADDLE_WIDTH
        ) {
          newDy = -Math.abs(newDy);
          const hitPos = (newX - paddleX) / PADDLE_WIDTH - 0.5;
          newDx = hitPos * BALL_SPEED * 2;
        }

        // Brick collisions
        setBricks((prevBricks) => {
          const newBricks = [...prevBricks];
          let hit = false;

          for (let i = 0; i < newBricks.length; i++) {
            const brick = newBricks[i];
            if (!brick.visible) continue;

            if (
              newX + BALL_SIZE / 2 >= brick.x &&
              newX - BALL_SIZE / 2 <= brick.x + brick.width &&
              newY + BALL_SIZE / 2 >= brick.y &&
              newY - BALL_SIZE / 2 <= brick.y + brick.height
            ) {
              newBricks[i] = { ...brick, visible: false };
              setScore((s) => s + 10);
              hit = true;

              const fromLeft = Math.abs(newX - brick.x);
              const fromRight = Math.abs(newX - (brick.x + brick.width));
              const fromTop = Math.abs(newY - brick.y);
              const fromBottom = Math.abs(newY - (brick.y + brick.height));
              const min = Math.min(fromLeft, fromRight, fromTop, fromBottom);

              if (min === fromTop || min === fromBottom) {
                newDy = -newDy;
              } else {
                newDx = -newDx;
              }
              break;
            }
          }

          if (newBricks.every((b) => !b.visible)) {
            setWon(true);
          }

          return newBricks;
        });

        // Game over
        if (newY >= height) {
          setGameOver(true);
          return prevBall;
        }

        return { x: newX, y: newY, dx: newDx, dy: newDy };
      });

      animationRef.current = requestAnimationFrame(gameLoop);
    };

    animationRef.current = requestAnimationFrame(gameLoop);

    return () => {
      if (animationRef.current) {
        cancelAnimationFrame(animationRef.current);
      }
    };
  }, [started, gameOver, won, paddleX, width, height]);

  const handlePaddleMove = (x: number) => {
    const newX = Math.max(0, Math.min(width - PADDLE_WIDTH, x - PADDLE_WIDTH / 2));
    setPaddleX(newX);
  };

  const handlePointerMove = (e: any) => {
    handlePaddleMove(e.nativeEvent.pageX || e.nativeEvent.clientX);
  };

  const handlePointerStart = (e: any) => {
    if (!started) setStarted(true);
    handlePaddleMove(e.nativeEvent.pageX || e.nativeEvent.clientX);
  };

  return (
    <View style={{ flex: 1, backgroundColor: "#1a1a2e" }}>
      <View
        style={{
          position: "absolute",
          top: 20,
          left: 0,
          right: 0,
          alignItems: "center",
          zIndex: 10,
        }}
      >
        <Text style={{ fontSize: 24, fontWeight: "bold", color: "#fff" }}>
          Score: {score}
        </Text>
      </View>

      {bricks.map(
        (brick, index) =>
          brick.visible && (
            <View
              key={index}
              style={{
                position: "absolute",
                left: brick.x,
                top: brick.y,
                width: brick.width,
                height: brick.height,
                backgroundColor: brick.color,
                borderRadius: 4,
                borderCurve: "continuous",
              }}
            />
          )
      )}

      <View
        style={{
          position: "absolute",
          left: ball.x - BALL_SIZE / 2,
          top: ball.y - BALL_SIZE / 2,
          width: BALL_SIZE,
          height: BALL_SIZE,
          backgroundColor: "#fff",
          borderRadius: BALL_SIZE / 2,
        }}
      />

      <Pressable
        onTouchMove={handlePointerMove}
        onTouchStart={handlePointerStart}
        onMouseMove={handlePointerMove}
        onPress={handlePointerStart}
        style={{
          position: "absolute",
          bottom: 0,
          left: 0,
          right: 0,
          height: 200,
        }}
      >
        <View
          style={{
            position: "absolute",
            left: paddleX,
            bottom: 100,
            width: PADDLE_WIDTH,
            height: PADDLE_HEIGHT,
            backgroundColor: "#fff",
            borderRadius: 6,
            borderCurve: "continuous",
          }}
        />
      </Pressable>

      {!started && (
        <View
          style={{
            position: "absolute",
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            alignItems: "center",
            justifyContent: "center",
            backgroundColor: "rgba(0,0,0,0.7)",
          }}
        >
          <Text style={{ fontSize: 32, fontWeight: "bold", color: "#fff", marginBottom: 20 }}>
            Arkanoid
          </Text>
          <Text style={{ fontSize: 18, color: "#fff" }}>Touch to Start</Text>
        </View>
      )}

      {gameOver && (
        <View
          style={{
            position: "absolute",
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            alignItems: "center",
            justifyContent: "center",
            backgroundColor: "rgba(0,0,0,0.7)",
          }}
        >
          <Text style={{ fontSize: 32, fontWeight: "bold", color: "#fff", marginBottom: 20 }}>
            Game Over
          </Text>
          <Text style={{ fontSize: 24, color: "#fff", marginBottom: 20 }}>
            Score: {score}
          </Text>
          <Pressable
            onPress={resetGame}
            style={{
              backgroundColor: "#4ECDC4",
              paddingHorizontal: 32,
              paddingVertical: 16,
              borderRadius: 8,
              borderCurve: "continuous",
            }}
          >
            <Text style={{ fontSize: 20, fontWeight: "bold", color: "#fff" }}>Play Again</Text>
          </Pressable>
        </View>
      )}

      {won && (
        <View
          style={{
            position: "absolute",
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            alignItems: "center",
            justifyContent: "center",
            backgroundColor: "rgba(0,0,0,0.7)",
          }}
        >
          <Text style={{ fontSize: 32, fontWeight: "bold", color: "#4ECDC4", marginBottom: 20 }}>
            You Win!
          </Text>
          <Text style={{ fontSize: 24, color: "#fff", marginBottom: 20 }}>
            Score: {score}
          </Text>
          <Pressable
            onPress={resetGame}
            style={{
              backgroundColor: "#4ECDC4",
              paddingHorizontal: 32,
              paddingVertical: 16,
              borderRadius: 8,
              borderCurve: "continuous",
            }}
          >
            <Text style={{ fontSize: 20, fontWeight: "bold", color: "#fff" }}>Play Again</Text>
          </Pressable>
        </View>
      )}
    </View>
  );
}
