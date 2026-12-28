import { render } from '@testing-library/react-native';

import { MonoText } from '../StyledText';

it('renders the mono font wrapper', async () => {
  const { getByText } = await render(<MonoText>Snapshot test!</MonoText>);

  expect(getByText('Snapshot test!')).toBeTruthy();
});
