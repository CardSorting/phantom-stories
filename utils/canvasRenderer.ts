
import { Story, StoryPage } from '../types';

export const CANVAS_SIZE = 1080;
const FONT_FACE = '"Crimson Pro", serif';
const CROSSFADE_DURATION = 0.8; // seconds

interface DrawFrameOptions {
  ctx: OffscreenCanvasRenderingContext2D | CanvasRenderingContext2D;
  story: Story;
  timeInSeconds: number;
  currentImage: HTMLImageElement | null;
  nextImage: HTMLImageElement | null;
}

/**
 * Renders a single frame to the canvas context.
 */
export const drawFrame = ({ ctx, story, timeInSeconds, currentImage, nextImage }: DrawFrameOptions) => {
  // Find active page
  let activePageIndex = 0;
  for (let i = 0; i < story.pages.length; i++) {
    if ((story.pages[i].startTime || 0) <= timeInSeconds + 0.1) {
      activePageIndex = i;
    } else {
      break;
    }
  }

  const currentPage = story.pages[activePageIndex];
  const nextPageIndex = activePageIndex + 1 < story.pages.length ? activePageIndex + 1 : -1;
  const nextPage = nextPageIndex !== -1 ? story.pages[nextPageIndex] : null;

  // Crossfade Logic
  let alpha = 1; // Alpha for next image
  let showNext = false;

  if (nextPage && nextPage.startTime !== undefined) {
      const timeUntilNext = nextPage.startTime - timeInSeconds;
      if (timeUntilNext < CROSSFADE_DURATION && timeUntilNext > 0) {
        alpha = 1 - (timeUntilNext / CROSSFADE_DURATION);
        showNext = true;
      }
  }

  // Draw Background
  ctx.fillStyle = '#fafaf9'; // stone-50
  ctx.fillRect(0, 0, CANVAS_SIZE, CANVAS_SIZE);

  // Helper to draw image cover
  const drawImg = (img: HTMLImageElement | null, opacity: number) => {
    if (!img || !img.width) return;
    ctx.globalAlpha = opacity;
    const scale = Math.max(CANVAS_SIZE / img.width, CANVAS_SIZE / img.height);
    const x = (CANVAS_SIZE / 2) - (img.width / 2) * scale;
    const y = (CANVAS_SIZE / 2) - (img.height / 2) * scale;
    ctx.drawImage(img, x, y, img.width * scale, img.height * scale);
  };

  // Draw Current Image (Base)
  drawImg(currentImage, 1);

  // Draw Next Image (Overlay)
  if (showNext && nextImage) {
    drawImg(nextImage, alpha);
  }
  
  ctx.globalAlpha = 1;

  // Darken bottom for text legibility
  const gradient = ctx.createLinearGradient(0, CANVAS_SIZE * 0.6, 0, CANVAS_SIZE);
  gradient.addColorStop(0, 'transparent');
  gradient.addColorStop(0.8, 'rgba(0,0,0,0.8)');
  ctx.fillStyle = gradient;
  ctx.fillRect(0, CANVAS_SIZE * 0.5, CANVAS_SIZE, CANVAS_SIZE * 0.5);

  // Determine which text to show (fade text with image?)
  // Generally keeps text of the dominant image
  const textPage = (showNext && alpha > 0.5) ? nextPage : currentPage;
  
  if (textPage) {
      ctx.fillStyle = 'white';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'bottom';
      
      // Slide Title
      if (textPage.slideTitle) {
        ctx.font = `italic 40px ${FONT_FACE}`;
        ctx.fillStyle = '#fbbf24'; // amber-400
        ctx.fillText(textPage.slideTitle, CANVAS_SIZE / 2, CANVAS_SIZE - 250);
      }

      // Narration
      ctx.font = `50px ${FONT_FACE}`;
      ctx.fillStyle = 'white';
      drawWrappedText(ctx, textPage.narration, CANVAS_SIZE / 2, CANVAS_SIZE - 220, CANVAS_SIZE - 100, 60);
  }
};

/**
 * Draws text wrapped within a specific width.
 */
function drawWrappedText(
  ctx: CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D, 
  text: string, 
  x: number, 
  y: number, 
  maxWidth: number, 
  lineHeight: number
) {
  const words = text.split(' ');
  let line = '';
  const lines: string[] = [];

  for (let n = 0; n < words.length; n++) {
    const testLine = line + words[n] + ' ';
    const metrics = ctx.measureText(testLine);
    const testWidth = metrics.width;
    if (testWidth > maxWidth && n > 0) {
      lines.push(line);
      line = words[n] + ' ';
    } else {
      line = testLine;
    }
  }
  lines.push(line);

  // Draw lines from bottom up (since y is the bottom anchor)
  // Actually, we usually draw from top down, but if we anchor at bottom...
  // Let's draw from the y position upwards
  const totalHeight = lines.length * lineHeight;
  let currentY = y - totalHeight + lineHeight; // Start at top of the block

  for (let i = 0; i < lines.length; i++) {
     ctx.fillText(lines[i], x, currentY);
     currentY += lineHeight;
  }
}
