// Vérification de l'intégration du monde AK Games

export function verifyWorldIntegration(worldManager, player) {
  if (!worldManager || !player) {
    throw new Error(
      '[SmokeTest] worldManager et player sont requis.'
    );
  }

  const continuity = worldManager.verifyRoadContinuity();
  const streaming = worldManager.runStreamingTest(0);

  worldManager.update(
    player.x ?? 0,
    player.z ?? 0
  );

  const report = {
    continuity,
    streaming,
    spawn: worldManager.getPOI('player_spawn'),
    garage: worldManager.getPOI('garage_car'),
    destination: worldManager.getPOI('mission_dest'),
    colliders: worldManager.getActiveColliders(
      player.x ?? 0,
      player.z ?? 0,
      25
    )
  };

  if (!report.continuity.ok) {
    console.warn(
      '[SmokeTest] Frontières routières à vérifier :',
      report.continuity.seams
    );
  }

  return report;
}
