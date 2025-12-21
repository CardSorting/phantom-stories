
import { Story } from '../types';
import { generatePageImage } from './geminiService';
import { getStylePromptModifier } from '../data/styles/registry';
import { drawBookPage, drawSocialSlide, CANVAS_SIZE } from '../utils/canvasRenderer';
import JSZip from 'jszip';
import { jsPDF } from 'jspdf';

// Helper to load or generate image
const loadOrGenerateImage = async (
    story: Story, 
    pageIndex: number, 
    styleModifier: string
): Promise<HTMLImageElement | null> => {
    const page = story.pages[pageIndex];
    let base64Data = page.imageData;

    if (!base64Data) {
        // Fallback: Generate on the fly if missing (shouldn't happen often if user viewed book)
        try {
            base64Data = await generatePageImage(page.imagePrompt, styleModifier);
            page.imageData = base64Data; // Cache it
        } catch (e) {
            console.error(`Failed to export image for page ${pageIndex}`, e);
            return null;
        }
    }

    return new Promise((resolve) => {
        const img = new Image();
        img.crossOrigin = "anonymous";
        img.onload = () => resolve(img);
        img.onerror = () => resolve(null);
        img.src = `data:image/png;base64,${base64Data}`;
    });
};

export const exportStoryToZip = async (
    story: Story,
    onProgress: (percent: number) => void
): Promise<Blob> => {
    const zip = new JSZip();
    const styleModifier = getStylePromptModifier(story.styleIds);
    
    // PDF Setup (A4-ish but 3:4 ratio)
    // 3:4 ratio. 1200x1600pts is big. Let's use points.
    // A4 is 595.28 x 841.89 (1:1.41)
    // We want 3:4 (0.75). A4 is 0.70. Close enough, but let's stick to custom size to match canvas.
    // Width: 600pt, Height: 800pt
    const pdf = new jsPDF({
        orientation: 'p',
        unit: 'pt',
        format: [600, 800]
    });

    const slideFolder = zip.folder("social_slides");
    
    // Canvas for rendering
    const slideCanvas = document.createElement('canvas');
    slideCanvas.width = CANVAS_SIZE;
    slideCanvas.height = CANVAS_SIZE;
    const slideCtx = slideCanvas.getContext('2d');

    const bookCanvas = document.createElement('canvas');
    bookCanvas.width = 1200;
    bookCanvas.height = 1600;
    const bookCtx = bookCanvas.getContext('2d');

    if (!slideCtx || !bookCtx) throw new Error("Canvas context failed");

    // Title Page for PDF
    // TODO: Add a fancy title page? For now, we start with page 1.

    const total = story.pages.length;

    for (let i = 0; i < total; i++) {
        const page = story.pages[i];
        
        // 1. Load Image
        const img = await loadOrGenerateImage(story, i, styleModifier);
        if (!img) continue;

        // 2. Generate Social Slide (1:1)
        drawSocialSlide(slideCtx, page, img);
        
        // Convert to blob and add to zip
        const slideBlob = await new Promise<Blob | null>(resolve => slideCanvas.toBlob(resolve, 'image/jpeg', 0.9));
        if (slideBlob) {
            slideFolder?.file(`slide_${i + 1}.jpg`, slideBlob);
        }

        // 3. Generate Book Page (3:4)
        drawBookPage(bookCtx, page, img, i + 1, false, story.title);
        const bookDataUrl = bookCanvas.toDataURL('image/jpeg', 0.85);

        // Add to PDF
        if (i > 0) pdf.addPage();
        pdf.addImage(bookDataUrl, 'JPEG', 0, 0, 600, 800);

        onProgress(((i + 1) / total) * 100);
    }

    // Add PDF to Zip
    const pdfBlob = pdf.output('blob');
    zip.file(`${story.title.replace(/[^a-z0-9]/gi, '_')}.pdf`, pdfBlob);

    // Generate Final Zip
    const content = await zip.generateAsync({ type: "blob" });
    return content;
};
