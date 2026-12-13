import type { KeralaCityVehicleId } from '../../storage/passes-rewards/featureUnlockStore';
import type { FreeRoamInstitutionMission } from '../shared/careerCampaignTypes';

/**
 * Free Roam Sandbox Settings & Institution Mission Dispatch Registry.
 * In Free Roam, all institutions, airport gates, helipad, and waterways are open to explore freely.
 */
export const FREE_ROAM_SANDBOX_FLAGS = {
  allBuildingsOpen: true,
  airportPerimeterGatesOpen: true,
  allVehiclesAccessible: true,
} as const;

export const FREE_ROAM_INSTITUTION_MISSIONS: Record<
  KeralaCityVehicleId,
  FreeRoamInstitutionMission
> = {
  car: {
    vehicleKind: 'car',
    institutionMl: 'SKSSF ഓഫീസ് / സഹചാരി സെന്റർ',
    titleMl: 'മഹല്ല് അനൗൺസ്‌മെന്റ് & സഹചാരി സപ്ലൈ മിഷൻ',
    descriptionMl:
      'മഹല്ല് റോഡുകളിലൂടെ അനൗൺസ്‌മെന്റ് നടത്തുകയോ സഹചാരി റിലീഫ് ബോക്സുകൾ എത്തിക്കുകയോ ചെയ്യാം.',
    rewardXp: 50,
    rewardSilver: 25,
  },
  ambulance: {
    vehicleKind: 'ambulance',
    institutionMl: 'മഹല്ല് ആശുപത്രി',
    titleMl: 'വിഖായ അടിയന്തര മെഡിക്കൽ വിതരണം',
    descriptionMl: 'ആശുപത്രി ഫാർമസിയിൽ നിന്ന് മരുന്നുകൾ എടുത്ത് മഹല്ല് കേന്ദ്രങ്ങളിൽ വേഗത്തിൽ എത്തിക്കൂ.',
    rewardXp: 60,
    rewardSilver: 30,
  },
  fireforce: {
    vehicleKind: 'fireforce',
    institutionMl: 'മഹല്ല് ഫയർ സ്റ്റേഷൻ',
    titleMl: 'അഗ്നിരക്ഷാ & വാട്ടർ കാനൺ മിഷൻ',
    descriptionMl: 'ഫയർ ലാഡറും വാട്ടർ കാനണും ഉപയോഗിച്ച് അടിയന്തര തീപിടിത്തം നിയന്ത്രണവിധേയമാക്കൂ.',
    rewardXp: 65,
    rewardSilver: 34,
  },
  jcb: {
    vehicleKind: 'jcb',
    institutionMl: 'നിർമ്മാണ യാർഡ് (JCB)',
    titleMl: 'JCB എക്സ്കവേറ്റർ മിഷനുകൾ (3 എണ്ണം)',
    descriptionMl: 'ഫ്രണ്ട് ലോഡറും റിയർ ബാക്ക്ഹോയും ഉപയോഗിച്ച് റോഡ് തടസ്സങ്ങളും കനാൽ മണ്ണും നീക്കം ചെയ്യൂ.',
    rewardXp: 70,
    rewardSilver: 36,
  },
  crane: {
    vehicleKind: 'crane',
    institutionMl: 'നിർമ്മാണ യാർഡ് & തുറമുഖം (ക്രെയിൻ)',
    titleMl: 'മൊബൈൽ ക്രെയിൻ ഹെവി ലിഫ്റ്റ് മിഷനുകൾ (3 എണ്ണം)',
    descriptionMl: 'ഹൈഡ്രോളിക് ബൂമും ഹുക്കും ഉപയോഗിച്ച് നിർമ്മാണ ബീമുകളും തുറമുഖ/എയർപോർട്ട് കണ്ടെയ്നറുകളും ഉയർത്തൂ.',
    rewardXp: 90,
    rewardSilver: 48,
  },
  helicopter: {
    vehicleKind: 'helicopter',
    institutionMl: 'എയർപോർട്ട് ഹെലിപാഡ്',
    titleMl: 'നഗര പ്രളയ വിഞ്ച് റിലീഫ് മിഷൻ',
    descriptionMl: 'ഹെലിപാഡിൽ നിന്ന് 4 റിലീഫ് ബോക്സുകൾ കയറ്റി നഗര ടെറസുകളിൽ വിഞ്ച് വഴി ഇറക്കൂ.',
    rewardXp: 85,
    rewardSilver: 45,
  },
  boat: {
    vehicleKind: 'boat',
    institutionMl: 'കനാൽ / നദി ബോട്ട് ജെട്ടി (കടവ്)',
    titleMl: 'ഗ്രാമീണ നദീതീര ബോട്ട് റിലീഫ് മിഷൻ',
    descriptionMl: 'ബോട്ട് ജെട്ടിയിൽ നിന്ന് 6 റിലീഫ് ബോക്സുകൾ കയറ്റി പുഴയോര ഗ്രാമീണ വീടുകളിൽ എത്തിക്കൂ.',
    rewardXp: 80,
    rewardSilver: 42,
  },
};
