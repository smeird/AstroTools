import {
  FIELD_OF_VIEW_PERSISTENCE_KEY,
  serializePersistedFieldOfViewState,
} from "@/features/field-of-view/model/persistence";
import {
  cameraSelectionFromConfiguration,
  imagingTrainFromConfiguration,
  serializeSharedCameraSelection,
  serializeSharedTelescopeSelection,
  serializeSharedImagingTrain,
  SHARED_CAMERA_SELECTION_KEY,
  SHARED_TELESCOPE_SELECTION_KEY,
  SHARED_IMAGING_TRAIN_KEY,
  telescopeSelectionFromConfiguration,
} from "@/features/shared-equipment/telescope-selection";

import {
  serializeEquipmentState,
  EQUIPMENT_PERSISTENCE_KEY,
  type ObservingSiteConditions,
} from "./schemas/equipment-state";
import type { EquipmentConfigurationState } from "@/features/field-of-view/model/equipment-configuration";

export function publishEquipment(
  state: EquipmentConfigurationState,
  rigName: string,
  site: ObservingSiteConditions,
) {
  const equipment = serializeEquipmentState(state, rigName, site);
  if (equipment)
    window.localStorage.setItem(
      EQUIPMENT_PERSISTENCE_KEY,
      equipment.toString(),
    );
  const persisted = serializePersistedFieldOfViewState(state);
  if (persisted)
    window.localStorage.setItem(FIELD_OF_VIEW_PERSISTENCE_KEY, persisted);
  const selectedTelescope = telescopeSelectionFromConfiguration(
    state.telescope,
  );
  if (selectedTelescope)
    window.localStorage.setItem(
      SHARED_TELESCOPE_SELECTION_KEY,
      serializeSharedTelescopeSelection(selectedTelescope),
    );
  const selectedCamera = cameraSelectionFromConfiguration(state.camera);
  if (selectedCamera)
    window.localStorage.setItem(
      SHARED_CAMERA_SELECTION_KEY,
      serializeSharedCameraSelection(selectedCamera),
    );
  const imagingTrain = imagingTrainFromConfiguration(state, rigName, site);
  if (imagingTrain)
    window.localStorage.setItem(
      SHARED_IMAGING_TRAIN_KEY,
      serializeSharedImagingTrain(imagingTrain),
    );
}
