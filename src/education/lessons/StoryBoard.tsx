import React, { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { AlertTriangle, CheckCircle2, RotateCcw, Sparkles } from 'lucide-react';
import {
  CollapsibleLessonDrawer,
  EasterEggItem,
  EasterEggSpot,
  FloatingSparkleField,
  GlitterBurstOverlay,
  LessonProgressTrack,
  LessonStepperNav,
  SwayingGardenPlants,
} from '../../components/GameEffects';
import { LessonCheckQuiz } from '../quizzes/LessonCheckQuiz';
import { MiniGameLessonKey, OptionalLessonMiniGame } from '../minigames/OptionalLessonMiniGame';
import { QuizAnswerMap } from '../../utils/gameStorage';
import { useAppFeatureSettings } from '../../storage/prefs/appFeatureSettings';
import { sound } from '../../audio/ui-sfx/sound';
import { narrator } from '../../audio/malayalam-narrator/narrator';
import story4MosqueHeritageImg from '../../assets/images/story4_mosque_heritage_1794948791130.jpg';
import story4ProsMosqueCleanImg from '../../assets/images/story4_pros_mosque_clean_1794948809302.jpg';
import story4ConsDivideImg from '../../assets/images/story4_cons_divide_1794948792657.jpg';
import story1CrossroadsImg from '../../assets/images/story1_crossroads_1794947415371.jpg';
import story1ProsPeaceImg from '../../assets/images/story1_pros_peace_1794947415950.jpg';
import story1ConsStormImg from '../../assets/images/story1_cons_storm_1794947415821.jpg';
import story2OasisNightImg from '../../assets/images/story2_oasis_night_1794947416911.jpg';
import story2ProsBlessingImg from '../../assets/images/story2_pros_blessing_1794947433790.jpg';
import story2ConsMirageImg from '../../assets/images/story2_cons_mirage_1794947434405.jpg';
import story3CyberCrossroadsImg from '../../assets/images/story3_cyber_crossroads_1794947434980.jpg';
import story3ProsShieldImg from '../../assets/images/story3_pros_shield_1794947434982.jpg';
import story3ConsWhirlpoolImg from '../../assets/images/story3_cons_whirlpool_1794947435150.jpg';

/* ============================================================================
 * VISUAL STORYBOARD ENGINE:
 *  AI Scene Image + Kid-Friendly Story Below + Pre-generated Male Narration
 *  -> User Choice at Bottom -> Next AI Image showing Pros & Cons!
 * ========================================================================== */

interface StoryOutcomeBranch {
  id: string;
  choiceLabel: string;
  choiceEmoji: string;
  isPositive: boolean;
  outcomeImage: string;
  outcomeImageAlt: string;
  outcomeTitle: string;
  outcomeStory: string;
  prosText: string;
  consText: string;
  outcomeSpeech: string;
}

interface StoryboardChapter {
  id: string;
  emoji: string;
  tag: string;
  title: string;
  sceneImage: string;
  sceneImageAlt: string;
  storyText: string;
  questionPrompt: string;
  sceneSpeech: string;
  branches: [StoryOutcomeBranch, StoryOutcomeBranch];
}

const STORYBOARD_CHAPTERS: StoryboardChapter[] = [
  {
    id: 'sb0_roots',
    emoji: '🌱',
    tag: 'കഥ 01 · സൃഷ്ടാവും പ്രവാചക മാർഗ്ഗവും & വഖഫ് പള്ളികളും',
    title: 'വഖഫ് പള്ളികളും നബി ﷺ വഴിയും: നമ്മൾ ആരുടെ കൂടെ നിൽക്കും?',
    sceneImage: story4MosqueHeritageImg,
    sceneImageAlt: 'ഖുർആൻ റഹലും മുളച്ചുവരുന്ന വിത്തും ആറ്റങ്ങളും പൈതൃക പള്ളിയും',
    storyText:
      'കൂട്ടുകാരേ, വിത്തും മഴയും സൂര്യനും നമ്മുടെ ഹൃദയമിടിപ്പുമെല്ലാം സൃഷ്ടിച്ച അല്ലാഹു, നമുക്ക് ശരിയായ വഴി ജീവിച്ചു കാണിക്കാൻ മുഹമ്മദ് നബി ﷺ-യെ അയച്ചു. നബി ﷺ നമുക്ക് ഖുർആനും ഹദീസും ശരിയായ രീതിയിൽ പഠിപ്പിച്ചു തന്നു; സ്വഹാബികൾ പോലും പ്രവാചകർ ﷺ പഠിപ്പിച്ചതനുസരിച്ചാണ് ഖുർആൻ മനസ്സിലാക്കിയതും വ്യാഖ്യാനിച്ചതും. ആ ശുദ്ധമായ അറിവ് തലമുറകളിലൂടെ നമ്മുടെ പണ്ഡിതന്മാർ നമുക്ക് പഠിപ്പിച്ചു തന്നു. എന്നാൽ പിന്നീട് ചിലർ ഈ പണ്ഡിത പരമ്പരയെ മാറ്റിനിർത്തി ഖുർആനും ഹദീസും സ്വന്തം തോന്നൽപോലെ വ്യാഖ്യാനിക്കാൻ തുടങ്ങി! അതിന്റെ ഫലമായി, നമ്മുടെ പൂർവികന്മാർ നാടിനായി വഖഫ് ചെയ്ത പള്ളികളിലെ മൗലിദും ഹദ്ദാദ് റാതീബും ദിക്ർ സദസ്സുകളും ആരാധനാ പാരമ്പര്യങ്ങളും നിർത്താൻ ചിലർ ശ്രമിക്കുന്നു.',
    questionPrompt: 'ഈ സമയത്ത് നമ്മുടെ നാട്ടിലെ വഖഫ് പള്ളിയുടെയും വിശ്വാസ പൈതൃകത്തിന്റെയും കാര്യത്തിൽ നിങ്ങൾ എന്ത് തീരുമാനിക്കും?',
    sceneSpeech:
      'വഖഫ് പള്ളികളും നബി സ്വല്ലല്ലാഹു അലൈഹി വസല്ലമയുടെ വഴിയും, നമ്മൾ ആരുടെ കൂടെ നിൽക്കും? കൂട്ടുകാരേ, വിത്തും മഴയും സൂര്യനും ഹൃദയമിടിപ്പുമെല്ലാം സൃഷ്ടിച്ച അല്ലാഹു നമുക്ക് ശരിയായ വഴി ജീവിച്ചു കാണിക്കാൻ മുഹമ്മദ് നബി സ്വല്ലല്ലാഹു അലൈഹി വസല്ലമയെ അയച്ചു. നബി സ്വല്ലല്ലാഹു അലൈഹി വസല്ലം നമുക്ക് ഖുർആനും ഹദീസും ശരിയായ രീതിയിൽ പഠിപ്പിച്ചു തന്നു. സ്വഹാബികൾ പോലും പ്രവാചകർ പഠിപ്പിച്ചതനുസരിച്ചാണ് ഖുർആൻ വ്യാഖ്യാനിച്ചത്. ആ ശുദ്ധമായ അറിവ് തലമുറകളിലൂടെ നമ്മുടെ പണ്ഡിതന്മാർ നമുക്ക് പഠിപ്പിച്ചു തന്നു. എന്നാൽ പിന്നീട് ചിലർ ഈ പണ്ഡിത പരമ്പരയെ മാറ്റിനിർത്തി ഖുർആനും ഹദീസും തോന്നിയപോലെ വ്യാഖ്യാനിക്കാൻ തുടങ്ങി. അതിന്റെ ഫലമായി നമ്മുടെ പൂർവികന്മാർ വഖഫ് ചെയ്ത പള്ളികളിലെ മൗലിദും ഹദ്ദാദ് റാതീബും ദിക്ർ സദസ്സുകളും നിർത്താൻ ചിലർ ശ്രമിക്കുന്നു. ഈ സമയത്ത് നിങ്ങൾ എന്ത് തീരുമാനിക്കും?',
    branches: [
      {
        id: 'sb0_pros',
        choiceEmoji: '🕌',
        choiceLabel:
          'പണ്ഡിതന്മാരോടൊപ്പം നിന്ന് ശരിയായ വിശ്വാസവും വഖഫ് പള്ളികളും മൗലിദ്-റാതീബ്-ദിക്ർ പാരമ്പര്യവും സംരക്ഷിക്കുക',
        isPositive: true,
        outcomeImage: story4ProsMosqueCleanImg,
        outcomeImageAlt: 'പ്രകാശമാനമായി സംരക്ഷിക്കപ്പെട്ട കേരള പള്ളിയും പൂന്തോട്ടവും',
        outcomeTitle: 'ഗുണഫലം: ശരിയായ വിശ്വാസവും ആത്മീയ പൈതൃകവും പൂത്തുലയുന്നു!',
        outcomeStory:
          'മികച്ച തീരുമാനം! സത്യപണ്ഡിതന്മാരോടൊപ്പം ഉറച്ചുനിന്നപ്പോൾ ശരിയായ വിശ്വാസവും (അഖീദ) ആരാധനാ ചിട്ടകളും പൂർവ്വികർ നൽകിയ വഖഫ് പള്ളികളും സുരക്ഷിതമായി! അറബി ഖുതുബയും മൗലിദും ഹദ്ദാദ് റാതീബും ദിക്ർ സദസ്സുകളും ഉൾപ്പെടെയുള്ള നല്ല പാരമ്പര്യം എല്ലാവർക്കും സന്തോഷവും വെളിച്ചവുമായി തുടർന്നു.',
        prosText:
          'ഗുണം: ശരിയായ വിശ്വാസവും ആരാധനകളും വഖഫ് സ്വത്തുക്കളും സംരക്ഷിക്കപ്പെടുന്നു; പ്രവാചകരിൽ ﷺ നിന്ന് പണ്ഡിതന്മാർ വഴി കിട്ടിയ നല്ല പാരമ്പര്യം നിലനിൽക്കുന്നു.',
        consText:
          'ശ്രദ്ധിക്കേണ്ടത്: ആരുടെയും പ്രലോഭനങ്ങളിൽ വീഴാതെ സത്യത്തിൽ ഉറച്ചുനിൽക്കാൻ നമ്മൾ എപ്പോഴും ജാഗ്രത പാലിക്കണം.',
        outcomeSpeech:
          'ഗുണഫലം: ശരിയായ വിശ്വാസവും ആത്മീയ പൈതൃകവും പൂത്തുലയുന്നു! മികച്ച തീരുമാനം! സത്യപണ്ഡിതന്മാരോടൊപ്പം ഉറച്ചുനിന്നപ്പോൾ ശരിയായ വിശ്വാസവും ആരാധനാ ചിട്ടകളും പൂർവ്വികർ നൽകിയ വഖഫ് പള്ളികളും സുരക്ഷിതമായി! അറബി ഖുതുബയും മൗലിദും ഹദ്ദാദ് റാതീബും ദിക്ർ സദസ്സുകളും ഉൾപ്പെടെയുള്ള നല്ല പാരമ്പര്യം എല്ലാവർക്കും സന്തോഷവും വെളിച്ചവുമായി തുടർന്നു.',
      },
      {
        id: 'sb0_cons',
        choiceEmoji: '⚠️',
        choiceLabel:
          'പണത്തിന്റെയോ സ്വയം-വ്യാഖ്യാനത്തിന്റെയോ പേരിൽ പണ്ഡിത പാരമ്പര്യവും സദസ്സുകളും നിർത്തലാക്കുക',
        isPositive: false,
        outcomeImage: story4ConsDivideImg,
        outcomeImageAlt: 'വിളക്കുകൾ അണഞ്ഞ ഇരുണ്ട പൈതൃക അങ്കണം',
        outcomeTitle: 'ദോഷഫലം: വിശ്വാസ തെളിമയും മുൻഗാമികളുടെ അമാനത്തും നഷ്ടപ്പെടുന്നു!',
        outcomeStory:
          'സൂക്ഷിക്കണം കൂട്ടുകാരേ! പണ്ഡിതന്മാരെ അവഗണിച്ച് സ്വന്തമായി വ്യാഖ്യാനിക്കാനും വഖഫ് ലക്ഷ്യങ്ങൾ മാറ്റാനും അനുവദിച്ചാൽ, ആരാധനകളിലെ കൃത്യതയും പള്ളികളിലെ ദിക്റും മൗലിദും നിലയ്ക്കുകയും ആളുകൾക്കിടയിൽ വലിയ ഭിന്നതയും സങ്കടവും ഉണ്ടാകുകയും ചെയ്യും!',
        prosText: 'താൽക്കാലിക നേട്ടം: ചിലർക്ക് സ്വാർത്ഥപരമായ ചെറിയ ലാഭം മാത്രമേ കിട്ടൂ.',
        consText:
          'ദോഷം: അഹ്ലുസ്സുന്നത്തി വൽ ജമാഅത്തിന്റെ നല്ല വിശ്വാസവും പാരമ്പര്യവും നഷ്ടപ്പെടുന്നു; സമുദായത്തിൽ ഐക്യമില്ലാതാകുന്നു.',
        outcomeSpeech:
          'ദോഷഫലം: വിശ്വാസ തെളിമയും മുൻഗാമികളുടെ അമാനത്തും നഷ്ടപ്പെടുന്നു! സൂക്ഷിക്കണം കൂട്ടുകാരേ! പണ്ഡിതന്മാരെ അവഗണിച്ച് വഖഫ് ലക്ഷ്യങ്ങൾ മാറ്റാൻ അനുവദിച്ചാൽ, പള്ളികളിലെ ദിക്റും മൗലിദും നിലയ്ക്കുകയും ആളുകൾക്കിടയിൽ വലിയ ഭിന്നതയും സങ്കടവും ഉണ്ടാകുകയും ചെയ്യും!',
      },
    ],
  },
  {
    id: 'sb1',
    emoji: '🕌',
    tag: 'കഥ 02 · 1995 ടാഗോർ ഹാൾ ചരിത്രം',
    title: 'രണ്ടു വഴികളുടെ കവല: ശാന്തതയോ ദേഷ്യത്തിന്റെ വഴിയോ?',
    sceneImage: story1CrossroadsImg,
    sceneImageAlt: 'തീരുമാനത്തിന്റെ രണ്ട് വഴികൾ കാണിക്കുന്ന കഥാ ചിത്രം',
    storyText:
      '1992-ന് ശേഷമുള്ള പ്രയാസമുള്ള കാലം! “നാട്ടിൽ പള്ളികൾ തകർക്കും, നമുക്ക് ദേഷ്യത്തോടെ തിരിച്ചടിക്കാം” എന്ന് ചിലർ യുവാക്കളെ വിളിക്കുന്നു. പക്ഷേ ശംസുൽ ഉലമ ഇ.കെ. അബൂബക്കർ മുസ്ലിയാർ (نَوَّرَ اللّٰهُ مَرْقَدَهُ) 1995-ൽ കോഴിക്കോട് ടാഗോർ ഹാളിൽ സമാധാനത്തിന്റെയും അറിവിന്റെയും വഴിയാണ് നബി ﷺ പഠിപ്പിച്ചതെന്ന് ഓർമ്മിപ്പിച്ചു!',
    questionPrompt: 'ഒരു നല്ല വിദ്യാർത്ഥി എന്ന നിലയിൽ നിങ്ങൾ ഏത് വഴി തിരഞ്ഞെടുക്കും?',
    sceneSpeech:
      'രണ്ടു വഴികളുടെ കവല: ശാന്തതയോ ദേഷ്യത്തിന്റെ വഴിയോ? 1992-ന് ശേഷമുള്ള പ്രയാസമുള്ള കാലം! നാട്ടിൽ പള്ളികൾ തകർക്കും, നമുക്ക് ദേഷ്യത്തോടെ തിരിച്ചടിക്കാം എന്ന് ചിലർ യുവാക്കളെ വിളിക്കുന്നു. പക്ഷേ ശംസുൽ ഉലമ ഇ കെ അബൂബക്കർ മുസ്ലിയാർ നവ്വറള്ളാഹു മർഖദഹു 1995-ൽ കോഴിക്കോട് ടാഗോർ ഹാളിൽ സമാധാനത്തിന്റെയും അറിവിന്റെയും വഴിയാണ് നബി സ്വല്ലല്ലാഹു അലൈഹി വസല്ലം പഠിപ്പിച്ചതെന്ന് ഓർമ്മിപ്പിച്ചു! ഒരു നല്ല വിദ്യാർത്ഥി എന്ന നിലയിൽ നിങ്ങൾ ഏത് വഴി തിരഞ്ഞെടുക്കും?',
    branches: [
      {
        id: 'sb1_pros',
        choiceEmoji: '🌿',
        choiceLabel: 'വിജ്ഞാനത്തിന്റെയും ജനാധിപത്യ സമാധാനത്തിന്റെയും പാത തിരഞ്ഞെടുക്കുക',
        isPositive: true,
        outcomeImage: story1ProsPeaceImg,
        outcomeImageAlt: 'സമാധാനവും വളർച്ചയും കാണിക്കുന്ന അനന്തരഫല ചിത്രം',
        outcomeTitle: 'ഗുണഫലം: സ്നേഹവും അറിവും എങ്ങും വളരുന്നു!',
        outcomeStory:
          'സൂപ്പർ കൂട്ടുകാരേ! 1995 ടാഗോർ ഹാൾ പ്രഖ്യാപനവും 1999 വാദിനൂർ സമ്മേളനവും പോലെ സമാധാനവും പഠനവും തിരഞ്ഞെടുത്തപ്പോൾ, ഇബാദ്-ട്രെൻഡ്-വിഖായ വിങ്ങുകളിലൂടെ ലക്ഷക്കണക്കിന് കൂട്ടുകാർക്ക് വെളിച്ചം പകരാനും സമൂഹത്തിൽ സ്നേഹം വളർത്താനും കഴിഞ്ഞു.',
        prosText:
          'ഗുണം: മതസൗഹാർദ്ദവും വിശ്വാസവും വളരുന്നു; വിദ്യാഭ്യാസ സ്ഥാപനങ്ങളും സേവന വിങ്ങുകളും എല്ലാവർക്കും തണലാകുന്നു.',
        consText:
          'ശ്രദ്ധിക്കേണ്ടത്: ശാന്തമായ വഴിക്ക് ക്ഷമ വേണം; ഉടനടി കയ്യടിയില്ലെങ്കിലും ദീർഘകാലം നന്മ നിലനിൽക്കും.',
        outcomeSpeech:
          'ഗുണഫലം: സ്നേഹവും അറിവും എങ്ങും വളരുന്നു! സൂപ്പർ കൂട്ടുകാരേ! 1995 ടാഗോർ ഹാൾ പ്രഖ്യാപനവും 1999 വാദിനൂർ സമ്മേളനവും പോലെ സമാധാനവും പഠനവും തിരഞ്ഞെടുത്തപ്പോൾ, ഇബാദ്, ട്രെൻഡ്, വിഖായ വിങ്ങുകളിലൂടെ ലക്ഷക്കണക്കിന് കൂട്ടുകാർക്ക് വെളിച്ചം പകരാനും സമൂഹത്തിൽ സ്നേഹം വളർത്താനും കഴിഞ്ഞു.',
      },
      {
        id: 'sb1_cons',
        choiceEmoji: '⚡',
        choiceLabel: 'വൈകാരിക ആവേശത്തിൽപ്പെട്ട് പ്രകോപന-തീവ്രവാദ വഴിയിൽ ചേരുക',
        isPositive: false,
        outcomeImage: story1ConsStormImg,
        outcomeImageAlt: 'കൊടുങ്കാറ്റും പാലം തകർച്ചയും കാണിക്കുന്ന ദോഷഫല ചിത്രം',
        outcomeTitle: 'ദോഷഫലം: വിശ്വാസവും ഐക്യവും തകരുന്നു!',
        outcomeStory:
          'നോക്കൂ, കൊടുങ്കാറ്റ് വന്നു! ദേഷ്യത്തിനും തീവ്രവാദ ചിന്തകൾക്കും പിന്നാലെ പോയവർ സമൂഹത്തിന്റെ സ്നേഹപ്പാലങ്ങൾ തകർക്കുകയും നിരപരാധികളായ ചെറുപ്പക്കാരുടെ ഭാവി നശിപ്പിക്കുകയും ചെയ്തു. ഈ തെറ്റായ വഴിയിൽ പോകരുതെന്ന് ശംസുൽ ഉലമ മുന്നറിയിപ്പ് നൽകിയിരുന്നു.',
        prosText: 'താൽക്കാലിക തോന്നൽ: തുടക്കത്തിൽ വലിയ ആവേശം തോന്നുമെങ്കിലും നല്ല ഫലമുണ്ടാകില്ല.',
        consText:
          'ദോഷം: സമാധാനം നഷ്ടപ്പെടുന്നു, യുവതലമുറ വഴിതെറ്റുന്നു, സമൂഹത്തിൽ ഭയമുണ്ടാകുന്നു.',
        outcomeSpeech:
          'ദോഷഫലം: വിശ്വാസവും ഐക്യവും തകരുന്നു! നോക്കൂ, കൊടുങ്കാറ്റ് വന്നു! ദേഷ്യത്തിനും തീവ്രവാദ ചിന്തകൾക്കും പിന്നാലെ പോയവർ സമൂഹത്തിന്റെ സ്നേഹപ്പാലങ്ങൾ തകർക്കുകയും നിരപരാധികളായ ചെറുപ്പക്കാരുടെ ഭാവി നശിപ്പിക്കുകയും ചെയ്തു.',
      },
    ],
  },
  {
    id: 'sb2',
    emoji: '🌙',
    tag: 'കഥ 03 · ഉമർ رَضِيَ اللّٰهُ عَنْهُ & ഇഖ്‌ലാസ്',
    title: 'രാത്രിയിലെ മൺകുടം: അല്ലാഹു അറിയാനോ ആളുകൾ പുകഴ്ത്താനോ?',
    sceneImage: story2OasisNightImg,
    sceneImageAlt: 'നക്ഷത്രരാത്രിയിൽ മരുപ്പച്ചയും കുടിവെള്ള കുടവും',
    storyText:
      'ചൂടുള്ള പകലിൽ നടന്ന് ക്ഷീണിച്ച യാത്രക്കാർക്ക് രാത്രിയിൽ ആരും കാണാതെ തണുത്ത കുടിവെള്ളം കൊണ്ടുകൊടുത്ത ഉമർ ബ്ൻ ഖത്താബ് رَضِيَ اللّٰهُ عَنْهُ-ന്റെ മനോഹരമായ കഥ കേട്ടിട്ടുണ്ടോ? പിറ്റേന്ന് “രാത്രി വെള്ളം തന്ന ആ നല്ല മനുഷ്യനെക്കുറിച്ച് നാളെ ഖലീഫ ഉമറിനോട് പറയാം” എന്ന് യാത്രക്കാർ സംസാരിക്കുന്നു.',
    questionPrompt: 'നിങ്ങളാണ് ആ സഹായം ചെയ്തതെങ്കിൽ അപ്പോൾ എന്ത് ചെയ്യും?',
    sceneSpeech:
      'രാത്രിയിലെ മൺകുടം: അല്ലാഹു അറിയാനോ ആളുകൾ പുകഴ്ത്താനോ? ചൂടുള്ള പകലിൽ നടന്ന് ക്ഷീണിച്ച യാത്രക്കാർക്ക് രാത്രിയിൽ ആരും കാണാതെ തണുത്ത കുടിവെള്ളം കൊണ്ടുകൊടുത്ത ഉമർ ബ്ൻ ഖത്താബ് റളിയള്ളാഹു അൻഹുവിന്റെ മനോഹരമായ കഥ കേട്ടിട്ടുണ്ടോ? പിറ്റേന്ന് രാത്രി വെള്ളം തന്ന ആ നല്ല മനുഷ്യനെക്കുറിച്ച് നാളെ ഖലീഫ ഉമറിനോട് പറയാം എന്ന് യാത്രക്കാർ സംസാരിക്കുന്നു. നിങ്ങളാണ് ആ സഹായം ചെയ്തതെങ്കിൽ അപ്പോൾ എന്ത് ചെയ്യും?',
    branches: [
      {
        id: 'sb2_pros',
        choiceEmoji: '💧',
        choiceLabel: 'പേര് പറയാതെ ഇഖ്‌ലാസോടെ (അല്ലാഹുവിനായി മാത്രം) മടങ്ങിപ്പോകുക',
        isPositive: true,
        outcomeImage: story2ProsBlessingImg,
        outcomeImageAlt: 'അനുഗ്രഹീതമായ സ്വർണ്ണ നീരുറവയും ബറകത്തും കാണിക്കുന്ന ചിത്രം',
        outcomeTitle: 'ഗുണഫലം: അറ്റമില്ലാത്ത ബറകത്തിന്റെ നീരുറവ!',
        outcomeStory:
          'അടിപൊളി കൂട്ടുകാരേ! വലിയ പദവിയിൽ ഇരുന്നിട്ടും കയ്യടി ആഗ്രഹിക്കാതെ ഇഖ്‌ലാസ് (നിഷ്കളങ്കത) കാത്തുസൂക്ഷിച്ചപ്പോൾ ആ നന്മ അല്ലാഹുവിന്റെ വലിയ പ്രതിഫലവും ബറകത്തുമായി പ്രകാശിച്ചു!',
        prosText:
          'ഗുണം: പ്രവർത്തിയിൽ അല്ലാഹുവിന്റെ തൃപ്തിയും ബറകത്തും കിട്ടുന്നു; നല്ല കൂട്ടുകാർ ഒപ്പം ചേരുന്നു.',
        consText:
          'ശ്രദ്ധിക്കേണ്ടത്: ആരും കയ്യടിച്ചില്ലെങ്കിലും വിഷമിക്കാതെ മനസ്സിനെ എപ്പോഴും അല്ലാഹുവിനായി വെക്കണം.',
        outcomeSpeech:
          'ഗുണഫലം: അറ്റമില്ലാത്ത ബറകത്തിന്റെ നീരുറവ! അടിപൊളി കൂട്ടുകാരേ! വലിയ പദവിയിൽ ഇരുന്നിട്ടും കയ്യടി ആഗ്രഹിക്കാതെ ഇഖ്‌ലാസ് കാത്തുസൂക്ഷിച്ചപ്പോൾ ആ നന്മ അല്ലാഹുവിന്റെ വലിയ പ്രതിഫലവും ബറകത്തുമായി പ്രകാശിച്ചു!',
      },
      {
        id: 'sb2_cons',
        choiceEmoji: '📣',
        choiceLabel: '“ഞാനാണ് ഖലീഫ!” എന്ന് വിളിച്ച് സ്വന്തം പേരും പുകഴ്ചയും വാങ്ങുക',
        isPositive: false,
        outcomeImage: story2ConsMirageImg,
        outcomeImageAlt: 'വരണ്ട മരുഭൂമിയും വീണുപോയ മൺകുടവും കാണിക്കുന്ന ചിത്രം',
        outcomeTitle: 'ദോഷഫലം: രിയാഅ് എന്ന മരീചികയിൽ നന്മ വറ്റിപ്പോകുന്നു!',
        outcomeStory:
          'സൂക്ഷിക്കുക കൂട്ടുകാരേ! ആളുകൾ കാണാനും പുകഴ്ത്താനും (രിയാഅ്) വേണ്ടി മാത്രം നന്മ ചെയ്താൽ, ആ നല്ല പ്രവൃത്തി മരുഭൂമിയിലെ ഒഴിഞ്ഞ കുടം പോലെ ഫലമില്ലാതായി പോകും.',
        prosText: 'താൽക്കാലിക ഗുണം: ആളുകളുടെ മുന്നിൽ അല്പനേരം കയ്യടി കിട്ടിയേക്കാം.',
        consText:
          'ദോഷം: ഇഖ്‌ലാസ് നശിക്കുന്നു; പദവി ഇല്ലാതാകുമ്പോൾ സഹായവും നിന്നുപോകുന്നു.',
        outcomeSpeech:
          'ദോഷഫലം: രിയാഅ് എന്ന മരീചികയിൽ നന്മ വറ്റിപ്പോകുന്നു! സൂക്ഷിക്കുക കൂട്ടുകാരേ! ആളുകൾ കാണാനും പുകഴ്ത്താനും വേണ്ടി മാത്രം നന്മ ചെയ്താൽ, ആ നല്ല പ്രവൃത്തി മരുഭൂമിയിലെ ഒഴിഞ്ഞ കുടം പോലെ ഫലമില്ലാതായി പോകും.',
      },
    ],
  },
  {
    id: 'sb3',
    emoji: '📱',
    tag: 'കഥ 04 · ഫോണിലെ സൈബർ കെണി',
    title: 'കളിയാക്കുന്ന വീഡിയോ കണ്ടപ്പോൾ: കമന്റ് തർക്കമോ ഡിജിറ്റൽ സുരക്ഷയോ?',
    sceneImage: story3CyberCrossroadsImg,
    sceneImageAlt: 'രണ്ട് ഡിജിറ്റൽ സ്ക്രീനുകൾ കാണിക്കുന്ന കഥാ ചിത്രം',
    storyText:
      'നമ്മുടെ വിശ്വാസത്തെ കളിയാക്കുന്ന ഒരു ദേഷ്യം പിടിപ്പിക്കുന്ന വീഡിയോ ഫോണിൽ വരുന്നു! താഴെ ആളുകൾ ചീത്തവിളിച്ചും തർക്കിച്ചും കമന്റിടുന്നു. എന്നാൽ ഫോണിലെ അൽഗോരിതം നമ്മൾ ദേഷ്യപ്പെട്ട് കമന്റ് ഇടാൻ കാത്തിരിക്കുകയാണ്!',
    questionPrompt: 'സോഷ്യൽ മീഡിയ മര്യാദ അനുസരിച്ച് നിങ്ങൾ ഏത് ബട്ടൺ അമർത്തും?',
    sceneSpeech:
      'കളിയാക്കുന്ന വീഡിയോ കണ്ടപ്പോൾ: കമന്റ് തർക്കമോ ഡിജിറ്റൽ സുരക്ഷയോ? നമ്മുടെ വിശ്വാസത്തെ കളിയാക്കുന്ന ഒരു ദേഷ്യം പിടിപ്പിക്കുന്ന വീഡിയോ ഫോണിൽ വരുന്നു! താഴെ ആളുകൾ ചീത്തവിളിച്ചും തർക്കിച്ചും കമന്റിടുന്നു. എന്നാൽ ഫോണിലെ അൽഗോരിതം നമ്മൾ ദേഷ്യപ്പെട്ട് കമന്റ് ഇടാൻ കാത്തിരിക്കുകയാണ്! സോഷ്യൽ മീഡിയ മര്യാദ അനുസരിച്ച് നിങ്ങൾ ഏത് ബട്ടൺ അമർത്തും?',
    branches: [
      {
        id: 'sb3_pros',
        choiceEmoji: '🔒',
        choiceLabel: 'തർക്കിക്കാതെ “Do Not Recommend” നൽകി, നമ്മുടെ പേജിൽ നല്ല കാര്യങ്ങൾ പങ്കുവെക്കുക',
        isPositive: true,
        outcomeImage: story3ProsShieldImg,
        outcomeImageAlt: 'പ്രകാശമാനമായ പച്ച ക്രിസ്റ്റൽ സുരക്ഷാ വലയവും ജ്ഞാന പൂന്തോട്ടവും',
        outcomeTitle: 'ഗുണഫലം: ഡിജിറ്റൽ കവചവും നല്ല സന്ദേശങ്ങളും!',
        outcomeStory:
          'സൂപ്പർ! വേണ്ടാത്ത കാര്യങ്ങളിൽ നിന്ന് ഒഴിഞ്ഞുനിൽക്കുന്ന (തർക്കുൽ മാലായഅ്നി) വഴി തിരഞ്ഞെടുത്തപ്പോൾ ആ മോശം വീഡിയോയ്ക്ക് ആളുകൾ കുറഞ്ഞു; പകരം നിങ്ങളുടെ നല്ല വീഡിയോകൾ ഒരുപാട് പേർക്ക് അറിവ് നൽകി!',
        prosText:
          'ഗുണം: മോശം വീഡിയോകൾ പ്രചരിക്കുന്നത് നിൽക്കുന്നു; മനസ്സമാധാനവും നല്ല അറിവുകളും വളരുന്നു.',
        consText:
          'ശ്രദ്ധിക്കേണ്ടത്: നല്ല റീലുകളും ചിത്രങ്ങളും ഉണ്ടാക്കാൻ അല്പം പഠനവും കഴിവും വളർത്തണം.',
        outcomeSpeech:
          'ഗുണഫലം: ഡിജിറ്റൽ കവചവും നല്ല സന്ദേശങ്ങളും! സൂപ്പർ! വേണ്ടാത്ത കാര്യങ്ങളിൽ നിന്ന് ഒഴിഞ്ഞുനിൽക്കുന്ന തർക്കുൽ മാലായഅ്നി വഴി തിരഞ്ഞെടുത്തപ്പോൾ ആ മോശം വീഡിയോയ്ക്ക് ആളുകൾ കുറഞ്ഞു; പകരം നിങ്ങളുടെ നല്ല വീഡിയോകൾ ഒരുപാട് പേർക്ക് അറിവ് നൽകി!',
      },
      {
        id: 'sb3_cons',
        choiceEmoji: '🌪️',
        choiceLabel: 'കമന്റ് ബോക്സിൽ കയറി ദേഷ്യത്തോടെ വഴക്കും തർക്കവും തുടങ്ങുക',
        isPositive: false,
        outcomeImage: story3ConsWhirlpoolImg,
        outcomeImageAlt: 'ഇരുണ്ട ചുഴലിക്കാറ്റും തർക്ക കെണിയും കാണിക്കുന്ന ചിത്രം',
        outcomeTitle: 'ദോഷഫലം: അൽഗോരിതം ചുഴലിക്കാറ്റിൽ കുടുങ്ങി!',
        outcomeStory:
          'കണ്ടോ കൂട്ടുകാരേ! നമ്മൾ ഓരോ തവണ ദേഷ്യപ്പെട്ട് കമന്റ് ഇട്ടപ്പോഴും കമ്പ്യൂട്ടർ ആ മോശം വീഡിയോ കൂടുതൽ ആളുകൾക്ക് കാണിച്ചുകൊടുത്തു! വെറുതെ നമ്മുടെ സമയവും മനസ്സമാധാനവും പോയി.',
        prosText: 'താൽക്കാലിക തോന്നൽ: ദേഷ്യം തീർത്തു എന്നൊരു ചെറിയ തോന്നൽ മാത്രമേ ഉണ്ടാകൂ.',
        consText:
          'ദോഷം: തെറ്റായ വീഡിയോയ്ക്ക് സൗജന്യ പ്രചാരം കിട്ടുന്നു; സമയവും സ്വഭാവവും നഷ്ടപ്പെടുന്നു.',
        outcomeSpeech:
          'ദോഷഫലം: അൽഗോരിതം ചുഴലിക്കാറ്റിൽ കുടുങ്ങി! കണ്ടോ കൂട്ടുകാരേ! നമ്മൾ ഓരോ തവണ ദേഷ്യപ്പെട്ട് കമന്റ് ഇട്ടപ്പോഴും കമ്പ്യൂട്ടർ ആ മോശം വീഡിയോ കൂടുതൽ ആളുകൾക്ക് കാണിച്ചുകൊടുത്തു! വെറുതെ നമ്മുടെ സമയവും മനസ്സമാധാനവും പോയി.',
      },
    ],
  },
];

interface VisualStoryboardArenaProps {
  initialTab?: string;
  devUnlocked?: boolean;
  onAwardXp: (amount: number, actionId: string) => void;
  onUnlockBadge: (badge: string) => void;
  onGoToMission1: () => void;
  onActiveLessonChange?: (lessonId: string) => void;
  onMarkLessonCompleted?: (lessonId: string) => void;
  completedLessonIds?: string[];
  quizAnswers: QuizAnswerMap;
  onQuizAnswered: (lessonId: string, selectedIdx: number, isCorrect: boolean) => void;
  collectedEggs?: string[];
  onClaimEasterEgg?: (egg: EasterEggItem) => void;
}

export const VisualStoryboardArena: React.FC<VisualStoryboardArenaProps> = ({
  initialTab,
  devUnlocked = false,
  onAwardXp,
  onUnlockBadge,
  onGoToMission1,
  onActiveLessonChange,
  onMarkLessonCompleted,
  completedLessonIds = [],
  quizAnswers,
  onQuizAnswered,
  collectedEggs = [],
  onClaimEasterEgg,
}) => {
  const resolveInitialIdx = (tab?: string) => {
    if (!tab) return 0;
    const found = STORYBOARD_CHAPTERS.findIndex((c) => c.id === tab);
    return found >= 0 ? found : 0;
  };

  const sbFeatureSettings = useAppFeatureSettings();
  const [chapterIdx, setChapterIdx] = useState(() => resolveInitialIdx(initialTab));
  const [pickedBranchId, setPickedBranchId] = useState<string | null>(null);
  const [visitedBranches, setVisitedBranches] = useState<string[]>([]);
  const [completedSbGames, setCompletedSbGames] = useState<string[]>([]);
  const [glitterKey, setGlitterKey] = useState(0);
  const [glitterMsg, setGlitterMsg] = useState('');

  const sbGameKeys: MiniGameLessonKey[] = ['sb_ch1', 'sb_ch2', 'sb_ch3', 'storyboard'];
  const sbQuizIds = ['storyboard_ch1', 'storyboard_ch2', 'storyboard_ch3', 'storyboard'];

  useEffect(() => {
    if (initialTab) {
      const idx = resolveInitialIdx(initialTab);
      setChapterIdx(idx);
      setPickedBranchId(null);
    }
  }, [initialTab]);

  const chapter = STORYBOARD_CHAPTERS[chapterIdx];
  const activeSbGameKey = sbGameKeys[chapterIdx] ?? 'storyboard';
  const activeSbQuizId = sbQuizIds[chapterIdx] ?? 'storyboard';
  const activeBranch =
    chapter.branches.find((b) => b.id === pickedBranchId) || null;
  const currentChapterQuizDone = Boolean(quizAnswers[activeSbQuizId]);
  const currentChapterCompleted =
    completedLessonIds.includes(activeSbQuizId) || completedLessonIds.includes('storyboard');
  const isLastChapter = chapterIdx === STORYBOARD_CHAPTERS.length - 1;
  const currentSbGameDone =
    currentChapterCompleted || completedSbGames.includes(activeSbGameKey);
  const canAdvanceCurrentChapter =
    devUnlocked || currentChapterCompleted || currentChapterQuizDone;

  useEffect(() => {
    onActiveLessonChange?.(activeSbQuizId);
  }, [activeSbQuizId, onActiveLessonChange]);

  useEffect(() => {
    if (currentChapterQuizDone && !completedLessonIds.includes(activeSbQuizId)) {
      onMarkLessonCompleted?.(activeSbQuizId);
    }
  }, [activeSbQuizId, currentChapterQuizDone, completedLessonIds, onMarkLessonCompleted]);

  useEffect(() => {
    if (activeBranch) {
      narrator.speak(activeBranch.outcomeSpeech, activeBranch.outcomeTitle);
    } else {
      narrator.speak(chapter.sceneSpeech, `${chapter.emoji} ${chapter.title}`);
    }
  }, [chapterIdx, pickedBranchId, chapter, activeBranch]);

  const handleSelectChapter = (idx: number) => {
    sound.unlockAudio();
    sound.playClick();
    if (STORYBOARD_CHAPTERS[idx]?.id === 'sb0_roots') {
      sound.playAdhan();
    } else {
      sound.playWriting();
    }
    setChapterIdx(idx);
    setPickedBranchId(null);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handlePickChoice = (branch: StoryOutcomeBranch) => {
    sound.unlockAudio();
    setPickedBranchId(branch.id);
    if (!visitedBranches.includes(branch.id)) {
      const nextVisited = [...visitedBranches, branch.id];
      setVisitedBranches(nextVisited);
      onAwardXp(branch.isPositive ? 30 : 15, `storyboard_${branch.id}`);
      if (nextVisited.length >= 4) {
        onUnlockBadge('SKSSF ചരിത്ര പഠിതാവ്');
      }
    }
    if (branch.isPositive) {
      sound.playSuccess();
      setGlitterMsg('✨ നന്മയുടെ പാത തിരഞ്ഞെടുത്തു! +30 XP');
      setGlitterKey((k) => k + 1);
    } else {
      sound.playError();
    }
  };

  const handleAdvanceStoryboard = () => {
    onMarkLessonCompleted?.(activeSbQuizId);
    if (!isLastChapter) {
      handleSelectChapter(chapterIdx + 1);
    } else {
      sound.playUnlock();
      onMarkLessonCompleted?.('storyboard');
      onGoToMission1();
    }
  };

  const oppositeBranch = activeBranch
    ? chapter.branches.find((b) => b.id !== activeBranch.id) || null
    : null;

  const nextSbLabel = !isLastChapter
    ? STORYBOARD_CHAPTERS[chapterIdx + 1].title
    : '🧭 എന്റെ SKSSF യാത്ര';

  return (
    <section className="space-y-4">
      {/* 1. GAME FIRST */}
      {sbFeatureSettings.features.allGames && (
        <div data-tour-target="play-game-cta">
          <OptionalLessonMiniGame
            key={`sb-game-${activeSbGameKey}`}
            lessonKey={activeSbGameKey}
            onAwardXp={onAwardXp}
            isCompleted={currentSbGameDone}
            onComplete={() =>
              setCompletedSbGames((prev) =>
                prev.includes(activeSbGameKey) ? prev : [...prev, activeSbGameKey]
              )
            }
          />
        </div>
      )}

      {/* 2. LESSON OPEN BY DEFAULT RIGHT AFTER GAME LAUNCHER */}
      <CollapsibleLessonDrawer
        key={`sb-lesson-${chapter.id}`}
        emoji={chapter.emoji}
        title={`കഥ ${chapterIdx + 1} · പാഠം & തീരുമാനം`}
        badgeText={`${chapterIdx + 1}/${STORYBOARD_CHAPTERS.length}`}
        onSpeak={() =>
          narrator.speak(
            activeBranch ? activeBranch.outcomeSpeech : chapter.sceneSpeech,
            activeBranch ? activeBranch.outcomeTitle : chapter.title
          )
        }
      >
        <AnimatePresence mode="wait">
          {!activeBranch ? (
            <motion.div
              key={`scene-${chapter.id}`}
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -12 }}
              className="bg-white rounded-2xl border border-emerald-200 overflow-hidden"
            >
              <div className="relative h-56 sm:h-80 w-full bg-slate-950 overflow-hidden">
                <img
                  src={chapter.sceneImage}
                  alt={chapter.sceneImageAlt}
                  className="w-full h-full object-cover"
                  referrerPolicy="no-referrer"
                />
                <FloatingSparkleField />
                <SwayingGardenPlants />
                {onClaimEasterEgg && (
                  <EasterEggSpot
                    eggId="egg_story_lantern"
                    collected={collectedEggs.includes('egg_story_lantern')}
                    onClaim={onClaimEasterEgg}
                    className="absolute top-3 left-3 z-30"
                  />
                )}
              </div>

              <div className="p-4 sm:p-5 space-y-4">
                <div className="space-y-1.5">
                  <p className="text-[11px] font-extrabold text-emerald-700">{chapter.tag}</p>
                  <h3 className="text-base sm:text-xl font-extrabold text-slate-900">
                    {chapter.emoji} {chapter.title}
                  </h3>
                  <p className="text-sm text-slate-700 leading-relaxed">
                    {chapter.storyText}
                  </p>
                </div>

                <div className="pt-3 border-t border-slate-200 space-y-2.5">
                  <p className="text-xs sm:text-sm font-extrabold text-emerald-950 flex items-center gap-1.5">
                    <Sparkles className="w-4 h-4 text-amber-500 shrink-0" />
                    <span>{chapter.questionPrompt}</span>
                  </p>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
                    {chapter.branches.map((branch) => (
                      <button
                        key={branch.id}
                        type="button"
                        onClick={() => handlePickChoice(branch)}
                        className="p-3.5 rounded-2xl border-2 border-b-4 border-slate-200 bg-slate-50 hover:bg-emerald-50 hover:border-emerald-600 text-left transition-all flex items-start gap-2.5"
                      >
                        <span className="text-xl leading-none shrink-0 mt-0.5">
                          {branch.choiceEmoji}
                        </span>
                        <p className="text-xs sm:text-sm font-extrabold text-slate-900 leading-snug">
                          {branch.choiceLabel}
                        </p>
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            </motion.div>
          ) : (
            <motion.div
              key={`outcome-${activeBranch.id}`}
              initial={{ opacity: 0, scale: 0.98 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0 }}
              className={`relative bg-white rounded-2xl border-2 overflow-hidden ${
                activeBranch.isPositive ? 'border-emerald-500' : 'border-red-400'
              }`}
            >
              <GlitterBurstOverlay triggerKey={glitterKey} label={glitterMsg} />

              <div className="relative h-56 sm:h-80 w-full bg-slate-950 overflow-hidden">
                <img
                  src={activeBranch.outcomeImage}
                  alt={activeBranch.outcomeImageAlt}
                  className="w-full h-full object-cover"
                  referrerPolicy="no-referrer"
                />
                {activeBranch.isPositive && <FloatingSparkleField />}
                <SwayingGardenPlants />
              </div>

              <div className="p-4 sm:p-5 space-y-3.5">
                <div>
                  <h3
                    className={`text-base sm:text-xl font-extrabold ${
                      activeBranch.isPositive ? 'text-emerald-900' : 'text-red-900'
                    }`}
                  >
                    {activeBranch.choiceEmoji} {activeBranch.outcomeTitle}
                  </h3>
                  <p className="text-sm text-slate-700 leading-relaxed mt-1.5">
                    {activeBranch.outcomeStory}
                  </p>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
                  <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 space-y-1">
                    <p className="text-xs font-extrabold text-emerald-900 flex items-center gap-1.5">
                      <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                      ഗുണവശം
                    </p>
                    <p className="text-xs text-emerald-950 leading-relaxed">
                      {activeBranch.prosText}
                    </p>
                  </div>

                  <div className="p-3.5 rounded-xl bg-amber-50 border border-amber-200 space-y-1">
                    <p className="text-xs font-extrabold text-amber-950 flex items-center gap-1.5">
                      <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0" />
                      ശ്രദ്ധിക്കേണ്ടത്
                    </p>
                    <p className="text-xs text-amber-950 leading-relaxed">
                      {activeBranch.consText}
                    </p>
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-200">
                  <button
                    type="button"
                    onClick={() => {
                      sound.playClick();
                      setPickedBranchId(null);
                    }}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-slate-300 bg-white text-slate-800 text-xs font-bold hover:bg-slate-50"
                  >
                    <RotateCcw className="w-3.5 h-3.5" /> തിരികെ
                  </button>

                  {oppositeBranch && (
                    <button
                      type="button"
                      onClick={() => handlePickChoice(oppositeBranch)}
                      className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-amber-100 border border-amber-300 text-amber-950 text-xs font-extrabold hover:bg-amber-200"
                    >
                      🔄 മറ്റേ തീരുമാനം കാണൂ
                    </button>
                  )}
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </CollapsibleLessonDrawer>

      {/* 3. STORYLINE (COLLAPSED) + MANDATORY QUIZ (UNLOCKS AFTER LESSON) */}
      <LessonCheckQuiz
        key={`sb-quiz-${activeSbQuizId}`}
        lessonId={activeSbQuizId}
        title={`കഥ ${chapterIdx + 1} · ക്വിസ്`}
        savedAnswer={quizAnswers[activeSbQuizId]}
        onAnswered={(lid, idx, ok) => {
          onQuizAnswered(lid, idx, ok);
          onMarkLessonCompleted?.(activeSbQuizId);
        }}
        onNextLesson={handleAdvanceStoryboard}
        nextLessonLabel={!isLastChapter ? 'അടുത്ത പാഠം' : 'എന്റെ SKSSF യാത്ര'}
      />

      {/* 4. NAVIGATION BELOW EVERYTHING */}
      <LessonStepperNav
        stepLabel={`സാഹചര്യ ബോർഡ് · ${chapterIdx + 1}/${STORYBOARD_CHAPTERS.length}`}
        currentStep={chapterIdx}
        totalSteps={STORYBOARD_CHAPTERS.length}
        prevLabel={
          chapterIdx > 0 ? STORYBOARD_CHAPTERS[chapterIdx - 1].title : undefined
        }
        onPrev={chapterIdx > 0 ? () => handleSelectChapter(chapterIdx - 1) : undefined}
        nextLabel={nextSbLabel}
        nextIsWorldAdvance={isLastChapter}
        nextDisabled={!canAdvanceCurrentChapter}
        onNext={handleAdvanceStoryboard}
      />

      <LessonProgressTrack
        stageTitle="📖 സാഹചര്യ ബോർഡ് · 4 പാഠങ്ങൾ"
        stageSubtitle="ഓരോ കഥയിലും ഗെയിമും ക്വിസും പൂർത്തിയാക്കി മുന്നേറാം"
        items={[
          { id: 'sb0_roots', lessonId: 'storyboard_ch1', emoji: '🕌', label: 'വഖഫ് & പണ്ഡിത പാരമ്പര്യം' },
          { id: 'sb1', lessonId: 'storyboard_ch2', emoji: '🌿', label: '1995 ടാഗോർ ഹാൾ & TREND' },
          { id: 'sb2', lessonId: 'storyboard_ch3', emoji: '🌙', label: 'ഇഖ്‌ലാസ് & സഹചാരി' },
          { id: 'sb3', lessonId: 'storyboard', emoji: '📱', label: 'സൈബർ മര്യാദ & സൈകോൺ' },
        ]}
        activeId={chapter.id}
        completedLessonIds={completedLessonIds}
        devUnlocked={devUnlocked}
        onSelectCompleted={(id) => {
          const nextIdx = STORYBOARD_CHAPTERS.findIndex((c) => c.id === id);
          if (nextIdx >= 0) handleSelectChapter(nextIdx);
        }}
      />
    </section>
  );
};
