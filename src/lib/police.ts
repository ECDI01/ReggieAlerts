import { Linking } from 'react-native';

/**
 * Stolen vehicle map switch and police number, from the website (app/config `stolen`).
 * When the map is off, "Report a sighting" opens the phone's dialler with the
 * police number ready to call (the person still presses Call).
 */
export function stolenSettings(config: any) {
  const s = config?.stolen ?? {};
  return {
    map: s.map !== false,
    tel: String(s.police_tel || '131444'),
    show: String(s.police_phone || '131 444'),
    label: String(s.police_label || 'Policelink'),
  };
}

export function callPolice(config: any) {
  const p = stolenSettings(config);
  return Linking.openURL(`tel:${p.tel}`);
}
