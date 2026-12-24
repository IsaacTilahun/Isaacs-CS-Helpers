/*
 * Saves scores and feedback in a Cloud Firestore database, over plain HTTP.
 * Without a project nothing is sent anywhere: scores stay on the device, and
 * the feedback page hands over to GitHub. What visitors may read and write is
 * decided by _kit/firestore.rules, not by this file, so nothing here is secret.
 */
const Store = (() => {
  const settings = {
    project: "", // the Firebase project id
    key: "", // its Web API key, which is meant to be public
    host: "https://firestore.googleapis.com",
  };
  const isOn = () => settings.project !== "";

  const send = async (path, body) => {
    const { host, project, key } = settings;
    const address = `${host}/v1/projects/${project}/databases/(default)/documents/${path}`;
    const response = await fetch(`${address}?key=${key}`, {
      method: "POST",
      body: JSON.stringify(body),
      signal: AbortSignal.timeout(10000),
    });
    if (!response.ok) throw new Error(`The database answered ${response.status}`);
    return response.json();
  };

  /* Firestore wraps every value in its type: 5 is { integerValue: "5" }. */
  const wrap = (value) =>
    typeof value === "number" ? { integerValue: String(value) } : { stringValue: value };
  const unwrap = ({ integerValue, stringValue }) =>
    integerValue === undefined ? stringValue : Number(integerValue);
  const each = (record, change) =>
    Object.fromEntries(Object.entries(record).map(([name, value]) => [name, change(value)]));

  /** Adds a record, such as { name: "ANA", right: 9 }, to a collection. */
  const add = (collection, record) => send(collection, { fields: each(record, wrap) });

  /** The records with the largest `field`, largest first. */
  const top = async (collection, field, limit) => {
    const [, parent, name] = collection.match(/^(.*)\/(\w+)$/);
    const rows = await send(`${parent}:runQuery`, {
      structuredQuery: {
        from: [{ collectionId: name }],
        orderBy: [{ field: { fieldPath: field }, direction: "DESCENDING" }],
        limit,
      },
    });
    return rows.filter((row) => row.document).map((row) => each(row.document.fields, unwrap));
  };

  return { settings, isOn, add, top };
})();
