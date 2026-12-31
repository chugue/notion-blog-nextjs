import React from 'react';
import { fireEvent, render, screen } from '../../../utils/test-utils';
import BookmarkIcon from '../../../../app/(blog)/_components/BookmarkIcon';

describe('BookmarkIcon', () => {
  const directUrl = 'https://example.com/favicon.ico';
  const proxySrc = `/api/notion-image?url=${encodeURIComponent(directUrl)}&icon=1`;

  it('should load the proxied icon first', () => {
    render(<BookmarkIcon src={proxySrc} alt="Example" />);

    expect(screen.getByAltText('Example')).toHaveAttribute('src', proxySrc);
  });

  it('should retry with the direct url when the proxy fails', () => {
    render(<BookmarkIcon src={proxySrc} alt="Example" />);

    fireEvent.error(screen.getByAltText('Example'));

    expect(screen.getByAltText('Example')).toHaveAttribute('src', directUrl);
  });

  it('should show the fallback icon when both sources fail', () => {
    const { container } = render(<BookmarkIcon src={proxySrc} alt="Example" />);

    fireEvent.error(screen.getByAltText('Example'));
    fireEvent.error(screen.getByAltText('Example'));

    expect(screen.queryByAltText('Example')).not.toBeInTheDocument();
    expect(container.querySelector('svg')).toBeInTheDocument();
  });
});
