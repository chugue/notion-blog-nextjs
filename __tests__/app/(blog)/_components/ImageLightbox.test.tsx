import { fireEvent, render, screen } from '@testing-library/react';
import ImageLightbox from '@/app/(blog)/_components/ImageLightbox';

const renderWithImages = () =>
    render(
        <div>
            <ImageLightbox />
            <figure className="notion-asset-wrapper notion-asset-wrapper-image">
                <img src="https://example.com/photo.png" alt="발표 사진" />
            </figure>
            <span className="notion-page-icon">
                <img src="https://example.com/icon.png" alt="아이콘" />
            </span>
        </div>
    );

describe('ImageLightbox', () => {
    it('본문 이미지 블록을 클릭하면 크게 보기 팝업을 연다', () => {
        renderWithImages();

        fireEvent.click(screen.getByAltText('발표 사진'));

        const enlarged = screen.getByTestId('lightbox-image');
        expect(enlarged).toHaveAttribute('src', 'https://example.com/photo.png');
        expect(screen.getByRole('dialog')).toBeInTheDocument();
    });

    it('닫기 버튼을 누르면 팝업이 닫힌다', () => {
        renderWithImages();
        fireEvent.click(screen.getByAltText('발표 사진'));

        fireEvent.click(screen.getByRole('button', { name: '닫기' }));

        expect(screen.queryByTestId('lightbox-image')).not.toBeInTheDocument();
    });

    it('본문 이미지 블록이 아닌 이미지는 팝업을 열지 않는다', () => {
        renderWithImages();

        fireEvent.click(screen.getByAltText('아이콘'));

        expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    });
});
