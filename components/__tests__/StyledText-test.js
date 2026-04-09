import { render } from '@testing-library/react-native';

import { MonoText } from '../StyledText';

it('renders the mono font wrapper', () => {
  const { getByText } = render(<MonoText>Snapshot test!</MonoText>);

  expect(getByText('Snapshot test!')).toBeTruthy();
});
